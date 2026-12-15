import { useEffect, useState } from 'react';
import PublicLayout from '../layouts/PublicLayout.jsx';
import Hero from '../components/Hero.jsx';
import CompleteTrainingSection from '../components/CompleteTrainingSection.jsx';
import CoursesSection from '../components/CoursesSection.jsx';
import TrainingHighlightsSection from '../components/TrainingHighlightsSection.jsx';
import AnnouncementsSection from '../components/AnnouncementsSection.jsx';
import AboutLocationSection from '../components/AboutLocationSection.jsx';
import AcademyVideosSection from '../components/AcademyVideosSection.jsx';
import WhatsAppChatWidget from '../components/WhatsAppChatWidget.jsx';

export default function HomePage({
  settings,
  videos,
  announcements,
  language,
  onToggleLanguage,
  t,
  onOpenAdmin,
  onOpenEnquiry,
  onOpenAboutCoach,
}) {
  const [chatOpen, setChatOpen] = useState(false);
  const [initialChatPrompt, setInitialChatPrompt] = useState('');
  const [homeSelectedCourse, setHomeSelectedCourse] = useState('Police');

  useEffect(() => {
    const allowMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

    if (!allowMotion || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    // Assign clean staggered delays per grid/container group
    const groups = document.querySelectorAll(
      '.dual-training-grid, .courses-grid, .pillars-grid, .conditioning-strip, .facilities-videos-grid, .announcements-grid'
    );
    groups.forEach((group) => {
      const cards = group.querySelectorAll(':scope > .reveal-card');
      cards.forEach((card, idx) => {
        card.style.setProperty('--reveal-delay', `${Math.min(idx, 5) * 75}ms`);
      });
    });

    const targets = Array.from(document.querySelectorAll('.reveal-block, .reveal-card'));
    if (targets.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.remove('reveal-pending');
            entry.target.classList.add('reveal-visible');
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -16px 0px' }
    );

    const frameId = requestAnimationFrame(() => {
      for (const el of targets) {
        const rect = el.getBoundingClientRect();
        const isInView = rect.top < window.innerHeight * 0.96 && rect.bottom > 8;
        if (isInView) {
          el.classList.remove('reveal-pending');
          el.classList.add('reveal-visible');
        } else {
          el.classList.remove('reveal-visible');
          el.classList.add('reveal-pending');
        }
        observer.observe(el);
      }
    });

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [announcements, videos]);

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

  function handleHomeEnquiryJump(course) {
    if (course) {
      setHomeSelectedCourse(course);
    }
    const target = document.getElementById('enquiry');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onOpenEnquiry?.(course);
    }
  }

  return (
    <PublicLayout
      settings={settings}
      language={language}
      onToggleLanguage={onToggleLanguage}
      t={t}
      currentView="public"
      onOpenAdmin={onOpenAdmin}
      onOpenEnquiry={onOpenEnquiry}
      onOpenAboutCoach={onOpenAboutCoach}
    >
      <Hero
        settings={settings}
        language={language}
        t={t}
        onOpenChat={() => handleOpenChat()}
        onOpenEnquiry={() => handleHomeEnquiryJump()}
      />
      <AnnouncementsSection
        announcements={announcements}
        t={t}
        onSelectCourseForForm={handleHomeEnquiryJump}
        onAskAnnouncement={(title) => handleOpenChat(`Tell me more about: ${title}`)}
      />
      <CoursesSection
        language={language}
        t={t}
        onAskCourse={handleAskCourse}
        onSelectCourseForForm={handleHomeEnquiryJump}
      />
      <TrainingHighlightsSection
        t={t}
        onOpenEnquiry={() => handleHomeEnquiryJump()}
      />
      <AboutLocationSection
        settings={settings}
        language={language}
        t={t}
        selectedCourse={homeSelectedCourse}
      />
      <CompleteTrainingSection
        t={t}
        onOpenEnquiry={() => handleHomeEnquiryJump()}
        onOpenChat={() => handleOpenChat()}
      />
      <AcademyVideosSection
        videos={videos}
        language={language}
        t={t}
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
