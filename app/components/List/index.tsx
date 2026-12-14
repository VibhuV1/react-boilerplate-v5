import type { ComponentType } from 'react';

import Ul from './Ul';
import Wrapper from './Wrapper';

interface ListWithItems<Item> {
  component: ComponentType<{ item: Item }>;
  items: Item[];
}

interface ListWithoutItems {
  component: ComponentType;
  items?: undefined;
}

type ListProps<Item> = ListWithItems<Item> | ListWithoutItems;

function List<Item extends { id: string | number }>(props: ListProps<Item>) {
  // If we have items, render them, otherwise render a single component
  let content;
  if (props.items) {
    const ItemComponent = props.component;
    content = props.items.map(item => (
      <ItemComponent key={`item-${item.id}`} item={item} />
    ));
  } else {
    const SingleComponent = props.component;
    content = <SingleComponent />;
  }

  return (
    <Wrapper>
      <Ul>{content}</Ul>
    </Wrapper>
  );
}

export default List;
