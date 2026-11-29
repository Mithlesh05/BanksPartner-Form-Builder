import { useParams } from 'react-router-dom';
import PublicForm from './PublicForm';

/** Preview uses the live form and CAN save responses so testing works. */
export default function FormPreview() {
  const { formId } = useParams();
  return <PublicForm formId={formId} preview={false} />;
}
