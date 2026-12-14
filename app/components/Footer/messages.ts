/*
 * Footer Messages
 *
 * This contains all the text for the Footer component.
 */
import {
  defineMessages,
  type MessageValue,
  type NoMessageValues,
} from 'react-intl';

export const scope = 'boilerplate.components.Footer';

/** What each message needs to be rendered. TypeScript checks it at every use. */
type MessageValues = {
  licenseMessage: NoMessageValues;
  authorMessage: { author: MessageValue };
};

export default defineMessages<MessageValues>({
  licenseMessage: {
    id: 'boilerplate.components.Footer.license.message',
    defaultMessage: 'This project is licensed under the MIT license.',
  },
  authorMessage: {
    id: 'boilerplate.components.Footer.author.message',
    defaultMessage: `
      Made with love by {author}.
    `,
  },
});
