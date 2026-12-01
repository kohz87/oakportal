export interface SignInProblems {
  email?: string;
  password?: string;
}

// What is missing from the sign-in form, said in the page instead of by the browser's own pop-up. Only blanks are checked here;
// whether the email and password belong together is for the server to say.
export function signInProblems(email: string, password: string): SignInProblems {
  const problems: SignInProblems = {};
  if (email.trim() === "") problems.email = "Enter your email address.";
  if (password === "") problems.password = "Enter your password.";
  return problems;
}
