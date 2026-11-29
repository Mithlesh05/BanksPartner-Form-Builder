import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FormProvider } from './context/FormContext';
import Home from './pages/Home';
import FormBuilder from './pages/FormBuilder';
import FormSettings from './pages/FormSettings';
import FormPreview from './pages/FormPreview';
import PublicForm from './pages/PublicForm';
import Responses from './pages/Responses';

export default function App() {
  return (
    <FormProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/builder/:formId" element={<FormBuilder />} />
          <Route path="/settings/:formId" element={<FormSettings />} />
          <Route path="/preview/:formId" element={<FormPreview />} />
          <Route path="/responses/:formId" element={<Responses />} />
          <Route path="/forms/:formId" element={<PublicForm />} />
          <Route path="/go/:formId" element={<PublicForm />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </FormProvider>
  );
}
