import { render } from '@testing-library/react';

import Item from '../Item';

describe('<Item />', () => {
  it('should render an <div> tag', () => {
    const { container } = render(<Item />);
    expect((container.firstChild as HTMLElement).tagName).toEqual('DIV');
  });

  it('should have a class attribute', () => {
    const { container } = render(<Item />);
    expect((container.firstChild as HTMLElement).hasAttribute('class')).toBe(
      true,
    );
  });

  it('should adopt a valid attribute', () => {
    const id = 'test';
    const { container } = render(<Item id={id} />);
    expect((container.firstChild as HTMLElement).hasAttribute('id')).toBe(true);
    expect((container.firstChild as HTMLElement).id).toEqual(id);
  });
});
