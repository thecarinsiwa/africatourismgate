'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  buildActivitiesSearchQuery,
  type ActivitiesSearchParams,
} from '../../lib/activities/listings';
import { useTranslations } from 'next-intl';
import {
  SearchFormInput,
  SearchFormLabel,
  SearchFormPanel,
  SearchFormSubmit,
} from '../shared';

type ActivitiesSearchFormProps = {
  initialValues: ActivitiesSearchParams;
};

export function ActivitiesSearchForm({ initialValues }: ActivitiesSearchFormProps) {
  const router = useRouter();
  const a = useTranslations('activities');

  const [searchInput, setSearchInput] = useState(initialValues.search ?? '');

  useEffect(() => {
    setSearchInput(initialValues.search ?? '');
  }, [initialValues.search]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    router.push(
      `/activities${buildActivitiesSearchQuery({
        search: searchInput.trim() || undefined,
      })}`,
    );
  }

  return (
    <SearchFormPanel id="activities-search" onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <SearchFormLabel>{a('searchLabel')}</SearchFormLabel>
          <SearchFormInput
            type="search"
            name="search"
            placeholder={a('searchPlaceholder')}
            value={searchInput}
            onChange={setSearchInput}
          />
        </div>
        <div className="flex items-end">
          <SearchFormSubmit label={a('searchSubmit')} />
        </div>
      </div>
    </SearchFormPanel>
  );
}
