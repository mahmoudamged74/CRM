import { useTranslation } from 'react-i18next'
import { useUsersLookup } from '@/hooks/useUsersLookup'
import { ROLE_ICON } from '@/utils/constants'
import AppSelect from './AppSelect'

export default function UserSelect({ value, onChange, allowEmpty = false, emptyLabel, ...props }) {
  const { t } = useTranslation()
  const users = useUsersLookup()
  const options = [
    ...(allowEmpty ? [{ value: '', label: emptyLabel || t('common.all'), icon: 'people' }] : []),
    ...users.map((u) => ({ value: u.id, label: u.name, icon: ROLE_ICON[u.role] || 'person' })),
  ]
  return <AppSelect value={value || ''} onChange={onChange} options={options} searchable={users.length > 6} {...props} />
}
