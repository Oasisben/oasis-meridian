import { BrowserRouter, Route, Routes } from 'react-router'
import EnquiryForm from './pages/EnquiryForm'
import Leads from './pages/Leads'
import Login from './pages/Login'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<EnquiryForm />} />
        <Route path="/login" element={<Login />} />
        <Route path="/leads" element={<Leads />} />
      </Routes>
    </BrowserRouter>
  )
}
