import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import Intro from './components/Intro';

export default function App() {
  return (
    <>
    <Intro />
    <Routes>
      <Route path="/:view?/:channel?" element={<Home />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </>
  );
}
