export interface Repo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  open_issues_count: number;
  owner: {
    login: string;
  };
}

export interface AppState {
  loading: boolean;
  error: Error | false;
  currentUser: string | false;
  userData: {
    repositories: Repo[] | false;
  };
}
