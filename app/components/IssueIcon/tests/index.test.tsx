import { render } from '@testing-library/react';

import IssueIcon from '../index';

describe('<IssueIcon />', () => {
  it('should render a SVG', () => {
    const { getByTestId } = render(<IssueIcon data-testid="svg" />);
    const element = getByTestId('svg');
    expect(element).toBeInTheDocument();
    expect(element.tagName).toBe('svg');
  });
});
