import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { clientsApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/context/AuthContext'
import PageHeader from '@/components/common/PageHeader'
import Loader from '@/components/common/Loader'
import ErrorState from '@/components/common/ErrorState'
import ClientForm, { clientToForm, emptyClient } from '@/components/clients/ClientForm'

export default function ClientFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  const { data, loading, error, reload } = useApi(() => clientsApi.get(id), [id], { enabled: isEdit })

  const submit = async (payload) => {
    setSaving(true)
    try {
      const res = isEdit ? await clientsApi.update(id, payload) : await clientsApi.create(payload)
      toast.success(isEdit ? t('clients.updated') : t('clients.created'))
      navigate(`/clients/${res.data.id}`, { replace: true })
    } catch (err) {
      setServerErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const back = isEdit ? `/clients/${id}` : '/clients'

  return (
    <div style={{ maxWidth: '60rem' }} className="mx-auto">
      <PageHeader icon={isEdit ? 'pencil-square' : 'person-plus'} title={isEdit ? t('clients.edit') : t('clients.add')}>
        <Link to={back} className="small text-decoration-none d-inline-block mb-2">
          <i className="bi bi-arrow-left flip-rtl d-inline-block me-1" />
          {t('common.back')}
        </Link>
      </PageHeader>
      {isEdit && loading && <Loader />}
      {isEdit && error && <ErrorState message={error} onRetry={reload} />}
      {(!isEdit || data) && !loading && (
        <ClientForm
          key={data?.data.id || 'new'}
          initial={isEdit ? clientToForm(data.data) : emptyClient(user.id)}
          onSubmit={submit}
          onCancel={() => navigate(back)}
          serverErrors={serverErrors}
          saving={saving}
        />
      )}
    </div>
  )
}
