/**
 *
 * LocaleToggle
 *
 */

import type { ChangeEventHandler, ReactNode } from 'react';
import type { MessageDescriptor } from 'react-intl';

import Select from './Select';
import ToggleOption from '../ToggleOption';

interface ToggleProps {
  onToggle?: ChangeEventHandler<HTMLSelectElement>;
  values?: readonly string[];
  value?: string;
  messages?: Record<string, MessageDescriptor>;
}

function Toggle(props: ToggleProps) {
  let content: ReactNode = <option>--</option>;

  // If we have items, render them
  if (props.values) {
    content = props.values.map(value => (
      <ToggleOption
        key={value}
        value={value}
        message={props.messages?.[value]}
      />
    ));
  }

  return (
    <Select value={props.value} onChange={props.onToggle}>
      {content}
    </Select>
  );
}

export default Toggle;
