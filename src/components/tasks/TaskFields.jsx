import { Col, Form, Row } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { TASK_TYPES, TASK_TYPE_ICON } from '@/utils/constants'
import AppSelect from '@/components/common/AppSelect'
import DatePicker from '@/components/common/DatePicker'
import { errorText } from '@/utils/forms'
import UserSelect from '@/components/common/UserSelect'

/**
 * Shared follow-up fields (title / type / due date / assignee / description).
 * Used by TaskFormModal, NoteForm (follow-up) and CompleteTaskModal (next follow-up).
 */
export default function TaskFields({ values, onChange, errors = {}, prefix = '', compact = false }) {
  const { t } = useTranslation()
  const set = (key) => (e) => onChange({ ...values, [key]: e?.target ? e.target.value : e })
  const err = (k) => errorText(t, errors, `${prefix}${k}`)

  return (
    <Row className="g-3">
      <Col xs={12}>
        <Form.Label>{t('tasks.fields.title')}</Form.Label>
        <Form.Control
          value={values.title}
          onChange={set('title')}
          placeholder={t('tasks.titlePlaceholder')}
          isInvalid={!!err('title')}
        />
        <Form.Control.Feedback type="invalid">{err('title')}</Form.Control.Feedback>
      </Col>
      <Col sm={6}>
        <Form.Label>{t('tasks.fields.type')}</Form.Label>
        <AppSelect
          value={values.type}
          onChange={set('type')}
          options={TASK_TYPES.map((type) => ({ value: type, label: t(`tasks.types.${type}`), icon: TASK_TYPE_ICON[type] }))}
        />
      </Col>
      <Col sm={6}>
        <Form.Label>{t('tasks.fields.dueAt')}</Form.Label>
        <DatePicker mode="datetime" value={values.dueAt} onChange={set('dueAt')} isInvalid={!!err('dueAt')} />
        {err('dueAt') && <div className="invalid-feedback d-block">{err('dueAt')}</div>}
      </Col>
      <Col sm={compact ? 12 : 6}>
        <Form.Label>{t('tasks.fields.assignedTo')}</Form.Label>
        <UserSelect value={values.assignedToId} onChange={set('assignedToId')} />
      </Col>
      {!compact && (
        <Col xs={12}>
          <Form.Label>
            {t('tasks.fields.description')} <span className="text-muted-2 fw-normal">({t('common.optional')})</span>
          </Form.Label>
          <Form.Control as="textarea" rows={2} value={values.description} onChange={set('description')} />
        </Col>
      )}
    </Row>
  )
}
