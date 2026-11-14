import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Roadmap } from './pages/Roadmap';
import { WeekPage } from './pages/WeekPage';
import { TopicIndex, TopicPage } from './pages/Topics';
import { DiagramIndex, DiagramPage } from './pages/Diagrams';
import { StackExplorer } from './pages/StackExplorer';
import { LabIndex, LabPage } from './pages/Labs';
import { CaseIndex, CasePage } from './pages/Cases';
import { ToolsIndex, ToolPage } from './pages/Tools';
import { Capstone } from './pages/Capstone';
import { Interview, MockInterview, OriginalQuestion } from './pages/Interview';
import { Study } from './pages/Study';
import { Glossary } from './pages/Glossary';
import { Commands } from './pages/Commands';
import { Resources } from './pages/Resources';
import { SearchPage } from './pages/Search';
import { About } from './pages/About';
import { NotFoundPage } from './pages/NotFound';

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/roadmap" element={<Roadmap />} />
        <Route path="/weeks/:week" element={<WeekPage />} />
        <Route path="/topics" element={<TopicIndex />} />
        <Route path="/topics/:id" element={<TopicPage />} />
        <Route path="/diagrams" element={<DiagramIndex />} />
        <Route path="/diagrams/:id" element={<DiagramPage />} />
        <Route path="/stack" element={<StackExplorer />} />
        <Route path="/labs" element={<LabIndex />} />
        <Route path="/labs/:id" element={<LabPage />} />
        <Route path="/cases" element={<CaseIndex />} />
        <Route path="/cases/:id" element={<CasePage />} />
        <Route path="/tools" element={<ToolsIndex />} />
        <Route path="/tools/:id" element={<ToolPage />} />
        <Route path="/capstone" element={<Capstone />} />
        <Route path="/interview" element={<Interview />} />
        <Route path="/interview/mock" element={<MockInterview />} />
        <Route path="/interview/original-question" element={<OriginalQuestion />} />
        <Route path="/study" element={<Study />} />
        <Route path="/study/:tab" element={<Study />} />
        <Route path="/glossary" element={<Glossary />} />
        <Route path="/commands" element={<Commands />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
