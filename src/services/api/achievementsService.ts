import api from './client';

const unwrap = (body: any) => body?.data ?? body ?? {};

export const getMedals = async () => {
  const response = await api.get('/achievements/medals');
  return unwrap(response.data);
};

export const getChallenges = async () => {
  const response = await api.get('/achievements/challenges');
  return unwrap(response.data);
};