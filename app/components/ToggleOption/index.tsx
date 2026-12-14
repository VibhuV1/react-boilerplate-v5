/**
 *
 * ToggleOption
 *
 */

import { useIntl, type MessageDescriptor } from 'react-intl';

interface ToggleOptionProps {
  value: string;
  message?: MessageDescriptor;
}

const ToggleOption = ({ value, message }: ToggleOptionProps) => {
  const intl = useIntl();
  return (
    <option value={value}>
      {message ? intl.formatMessage(message) : value}
    </option>
  );
};

export default ToggleOption;
