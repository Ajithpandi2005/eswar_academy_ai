import { useState } from 'react';
import PublicLayout from '../layouts/PublicLayout.jsx';
import Hero from '../components/Hero.jsx';
import AnnouncementsSection from '../components/AnnouncementsSection.jsx';
import TrainingHighlightsSection from '../components/TrainingHighlightsSection.jsx';
import CoursesSection from '../components/CoursesSection.jsx';
import AboutLocationSection from '../components/AboutLocationSection.jsx';
import EnquiryFormSection from '../components/EnquiryFormSection.jsx';
import WhatsAppChatWidget from '../components/WhatsAppChatWidget.jsx';

export default function HomePage({
  settings,
  videos,
  announcements,
  language,
  onToggleLanguage,
  t,
  onOpenAdmin,
}) {
  const [chatOpen, setChatOpen] = useState(false);
  const [initialChatPrompt, setInitialChatPrompt] = useState('');
  const [selectedFormCourse, setSelectedFormCourse] = useState('Police');

  function handleOpenChat(prompt = '') {
    if (prompt) setInitialChatPrompt(prompt);
    setChatOpen(true);
  }

  function handleAskCourse(courseKey) {
    const promptMap = {
      Police: 'Police Training',
      Army: 'Army Training',
      SSC: 'SSC Coaching',
    };
    handleOpenChat(promptMap[courseKey] || courseKey);
  }

  return (
    <PublicLayout
      settings={settings}
      language={language}
      onToggleLanguage={onToggleLanguage}
      t={t}
      onOpenAdmin={onOpenAdmin}
    >
      <Hero settings={settings} t={t} onOpenChat={() => handleOpenChat()} />
      <AnnouncementsSection
        announcements={announcements}
        t={t}
        onSelectCourseForForm={setSelectedFormCourse}
        onAskAnnouncement={(title) => handleOpenChat(`Tell me more about: ${title}`)}
      />
      <TrainingHighlightsSection t={t} />
      <CoursesSection
        settings={settings}
        language={language}
        t={t}
        onAskCourse={handleAskCourse}
        onSelectCourseForForm={setSelectedFormCourse}
      />
      <AboutLocationSection settings={settings} videos={videos} language={language} t={t} />
      <EnquiryFormSection
        language={language}
        t={t}
        preselectedCourse={selectedFormCourse}
      />
      <WhatsAppChatWidget
        isOpen={chatOpen}
        onToggle={() => setChatOpen((prev) => !prev)}
        initialPrompt={initialChatPrompt}
        onConsumeInitialPrompt={() => setInitialChatPrompt('')}
        language={language}
        settings={settings}
        t={t}
      />
    </PublicLayout>
  );
}
