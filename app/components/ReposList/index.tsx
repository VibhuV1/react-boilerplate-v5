import type { AppState } from 'containers/App/types';

import List from 'components/List';
import ListItem from 'components/ListItem';
import LoadingIndicator from 'components/LoadingIndicator';
import RepoListItem from 'containers/RepoListItem';

interface ReposListProps {
  loading?: boolean;
  error?: AppState['error'];
  repos?: AppState['userData']['repositories'];
}

function ReposList({ loading, error, repos }: ReposListProps) {
  if (loading) {
    return <List component={LoadingIndicator} />;
  }

  if (error !== false) {
    const ErrorComponent = () => (
      <ListItem item="Something went wrong, please try again!" />
    );
    return <List component={ErrorComponent} />;
  }

  if (repos && repos.length) {
    return <List items={repos} component={RepoListItem} />;
  }

  return null;
}

export default ReposList;
