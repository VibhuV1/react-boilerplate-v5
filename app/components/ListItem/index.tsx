import type { ReactNode } from 'react';

import Item from './Item';
import Wrapper from './Wrapper';

interface ListItemProps {
  item?: ReactNode;
}

function ListItem(props: ListItemProps) {
  return (
    <Wrapper>
      <Item>{props.item}</Item>
    </Wrapper>
  );
}

export default ListItem;
