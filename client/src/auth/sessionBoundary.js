let sessionEpoch = 0;

export function getSessionEpoch() {
  return sessionEpoch;
}

export function isCurrentSessionEpoch(epoch) {
  return epoch === sessionEpoch;
}

function beginSessionBoundary(queryClient) {
  sessionEpoch += 1;
  void queryClient.cancelQueries();
  queryClient.removeQueries();
}

export function establishAuthenticatedSession(queryClient, user) {
  beginSessionBoundary(queryClient);
  queryClient.setQueryData(['me'], { user });
}

export function clearAuthenticatedSession(queryClient) {
  beginSessionBoundary(queryClient);
  queryClient.setQueryData(['me'], null);
}
