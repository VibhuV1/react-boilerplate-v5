/*
 *
 * LanguageProvider
 *
 * This component connects the redux state language locale to the
 * IntlProvider component and i18n messages (loaded from `app/translations`)
 */

import { Children, type ReactElement } from 'react';
import { useSelector } from 'react-redux';
import { createSelector } from 'reselect';
import { IntlProvider } from 'react-intl';

import { DEFAULT_LOCALE } from '../../locales';
import { makeSelectLocale } from './selectors';

const stateSelector = createSelector(makeSelectLocale(), locale => ({
  locale,
}));

interface LanguageProviderProps {
  messages: Record<string, Record<string, string>>;
  children: ReactElement;
}

export default function LanguageProvider(props: LanguageProviderProps) {
  const { locale } = useSelector(stateSelector);
  return (
    <IntlProvider
      locale={locale}
      defaultLocale={DEFAULT_LOCALE}
      messages={props.messages[locale]}
    >
      {Children.only(props.children)}
    </IntlProvider>
  );
}
