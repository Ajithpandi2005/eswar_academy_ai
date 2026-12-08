import { useEffect, useState } from 'react';
import PublicLayout from '../layouts/PublicLayout.jsx';
import Hero from '../components/Hero.jsx';
import AnnouncementsSection from '../components/AnnouncementsSection.jsx';
import TrainingHighlightsSection from '../components/TrainingHighlightsSection.jsx';
import CoursesSection from '../components/CoursesSection.jsx';
import AboutLocationSection from '../components/AboutLocationSection.jsx';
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

  useEffect(() => {
    const allowMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

    if (!allowMotion || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    // Assign clean staggered delays per grid/container group
    const groups = document.querySelectorAll(
      '.announcements-grid, .pillars-grid, .conditioning-strip, .courses-grid, .info-right-stack, .video-gallery-list, .footer-grid'
    );
    groups.forEach((group) => {
      const cards = group.querySelectorAll(':scope > .reveal-card');
      cards.forEach((card, idx) => {
        card.style.setProperty('--reveal-delay', `${Math.min(idx, 5) * 90}ms`);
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
          } else {
            entry.target.classList.remove('reveal-visible');
            entry.target.classList.add('reveal-pending');
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -12px 0px' }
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
        t={t}
        onOpenChat={() => handleOpenChat()}
        onOpenEnquiry={() => onOpenEnquiry?.()}
      />
      <AnnouncementsSection
        announcements={announcements}
        t={t}
        onSelectCourseForForm={(course) => onOpenEnquiry?.(course)}
        onAskAnnouncement={(title) => handleOpenChat(`Tell me more about: ${title}`)}
      />
      <TrainingHighlightsSection t={t} onOpenEnquiry={() => onOpenEnquiry?.()} />
      <CoursesSection
        settings={settings}
        language={language}
        t={t}
        onAskCourse={handleAskCourse}
        onSelectCourseForForm={(course) => onOpenEnquiry?.(course)}
      />
      <AboutLocationSection settings={settings} videos={videos} language={language} t={t} />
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
