import { supabase } from '@/lib/supabase';

export interface CommunityProfile {
  user_id: string;
  full_name: string;
  slug: string | null;
}

export type CommunityQuestion = QuestionWithProfile;

export interface QuestionWithProfile {
  id: string;
  author_id: string;
  title: string;
  content: string;
  category: string;
  is_closed: boolean;
  created_at: string;
  author_profile: CommunityProfile | null;
}

export interface AnswerWithProfile {
  id: string;
  question_id: string;
  author_id: string;
  content: string;
  is_accepted: boolean;
  created_at: string;
  author_profile: CommunityProfile | null;
}

type QuestionRow = Omit<QuestionWithProfile, 'author_profile'>;
type AnswerRow = Omit<AnswerWithProfile, 'author_profile'>;

async function fetchProfiles(userIds: string[]) {
  const uniqueIds = [...new Set(userIds)];
  if (uniqueIds.length === 0) return new Map<string, CommunityProfile>();

  const { data, error } = await supabase
    .from('public_profiles')
    .select('user_id, full_name, slug')
    .in('user_id', uniqueIds);

  if (error) throw error;

  return new Map((data ?? []).map((profile) => [profile.user_id, profile]));
}

export async function fetchQuestions(
  category = 'all',
): Promise<CommunityQuestion[]> {
  let query = supabase
    .from('community_questions')
    .select('id, author_id, title, content, category, is_closed, created_at')
    .order('created_at', { ascending: false });

  if (category !== 'all') query = query.eq('category', category);

  const { data, error } = await query.returns<QuestionRow[]>();
  if (error) throw error;

  const rows = data ?? [];
  const profiles = await fetchProfiles(rows.map((question) => question.author_id));
  return rows.map((question) => ({
    ...question,
    author_profile: profiles.get(question.author_id) ?? null,
  }));
}

export async function createQuestion(
  title: string,
  content: string,
  category: string,
): Promise<void> {
  const { error } = await supabase.rpc('create_community_question', {
    p_title: title,
    p_content: content,
    p_category: category,
  });

  if (error) throw error;
}

export async function fetchQuestionDetails(
  questionId: string,
): Promise<QuestionWithProfile | null> {
  const { data, error } = await supabase
    .from('community_questions')
    .select('id, author_id, title, content, category, is_closed, created_at')
    .eq('id', questionId)
    .maybeSingle<QuestionRow>();

  if (error) throw error;
  if (!data) return null;

  const profiles = await fetchProfiles([data.author_id]);
  return {
    ...data,
    author_profile: profiles.get(data.author_id) ?? null,
  };
}

export async function fetchAnswers(
  questionId: string,
): Promise<AnswerWithProfile[]> {
  const { data, error } = await supabase
    .from('community_answers')
    .select('id, question_id, author_id, content, is_accepted, created_at')
    .eq('question_id', questionId)
    .order('is_accepted', { ascending: false })
    .order('created_at', { ascending: true })
    .returns<AnswerRow[]>();

  if (error) throw error;

  const rows = data ?? [];
  const profiles = await fetchProfiles(rows.map((answer) => answer.author_id));

  return rows.map((answer) => ({
    ...answer,
    author_profile: profiles.get(answer.author_id) ?? null,
  }));
}

export async function createAnswer(
  questionId: string,
  content: string,
): Promise<void> {
  const { error } = await supabase
    .from('community_answers')
    .insert({ question_id: questionId, content });

  if (error) throw error;
}

export async function acceptAnswer(answerId: string): Promise<void> {
  const { error } = await supabase.rpc('accept_community_answer', {
    p_answer_id: answerId,
  });

  if (error) throw error;
}
