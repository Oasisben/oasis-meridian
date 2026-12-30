// The token is kept in the browser so a refresh does not log you out
export const session = {
  get: () => localStorage.getItem('token'),
  set: (token: string) => localStorage.setItem('token', token),
  clear: () => localStorage.removeItem('token'),
}
