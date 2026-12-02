/**
 * Prezidox — Feature Module Registry
 * ----------------------------------
 * Single source of truth for every admin-managed public module. Each module is
 * backed by the shared FeatureItem table (field `module` = the key below).
 *
 * This registry drives BOTH:
 *   - the admin console (which modules exist, their sub-categories, which
 *     optional fields to show in the editor), and
 *   - the public API / pages (labels, taglines, how to render each card).
 *
 * To add a new feature module: add an entry here. No new table, no new route.
 */

const MODULES = {
  opportunities: {
    key: 'opportunities',
    label: 'Opportunity',
    plural: 'Opportunities',
    nav: 'Opportunities Board',
    tagline: 'Scholarships, competitions, internships and more — never miss a deadline.',
    icon: 'trophy',
    categories: ['Scholarship', 'Competition', 'Hackathon', 'Internship', 'Fellowship', 'Grant', 'Conference', 'Other'],
    fields: ['category', 'organization', 'eligibility', 'deadline', 'link', 'location', 'coverImage'],
    linkLabel: 'Apply',
  },
  resources: {
    key: 'resources',
    label: 'Resource',
    plural: 'Resources',
    nav: 'Resource Drive',
    tagline: 'Past questions, 100–500L course materials, syllabus breakdowns and GST packs.',
    icon: 'book',
    categories: ['Past Questions', 'Course Material', 'Syllabus', 'GST Pack', 'Handout', 'Textbook', 'Other'],
    fields: ['category', 'course', 'level', 'link', 'coverImage'],
    linkLabel: 'Open',
  },
  mentorship: {
    key: 'mentorship',
    label: 'Mentor',
    plural: 'Mentorship',
    nav: 'Mentorship & Consult',
    tagline: '1-on-1 academic guidance, admission coaching and departmental navigation.',
    icon: 'people',
    categories: ['Admission Coaching', '1-on-1 Mentorship', 'Departmental Guidance', 'Career Consult', 'Other'],
    fields: ['category', 'mentor', 'price', 'link', 'coverImage'],
    linkLabel: 'Book',
  },
  housing: {
    key: 'housing',
    label: 'Listing',
    plural: 'Housing',
    nav: 'Housing',
    tagline: 'Verified hostels and accommodation, on and off campus.',
    icon: 'home',
    categories: ['Off-Campus Hostel', 'Inside-Campus Hostel', 'BQ / Self-Contain', 'Shared Apartment', 'Other'],
    fields: ['category', 'location', 'price', 'link', 'coverImage'],
    linkLabel: 'Enquire',
  },
  projects: {
    key: 'projects',
    label: 'Service',
    plural: 'Project Writing',
    nav: 'Project Writing',
    tagline: 'Final-year project support, chapter by chapter, from vetted writers.',
    icon: 'doc',
    categories: ['Full Project', 'Chapter Support', 'Data Analysis', 'Proofreading & Formatting', 'Consultation', 'Other'],
    fields: ['category', 'price', 'link'],
    linkLabel: 'Request',
  },
  events: {
    key: 'events',
    label: 'Event',
    plural: 'Campus Life',
    nav: 'Campus Life',
    tagline: 'Campus events, clubs and volunteer drives — all in one feed.',
    icon: 'calendar',
    categories: ['Event', 'Club / Association', 'Volunteer Drive', 'Seminar', 'Other'],
    fields: ['category', 'startsAt', 'location', 'link', 'coverImage'],
    linkLabel: 'Register',
  },
  skills: {
    key: 'skills',
    label: 'Skill',
    plural: 'Skills',
    nav: 'Skills',
    tagline: 'Learn real skills from fellow students — or teach what you know.',
    icon: 'briefcase',
    categories: ['Tech', 'Design', 'Business', 'Language', 'Professional Dev', 'Other'],
    fields: ['category', 'mentor', 'price', 'link', 'coverImage'],
    linkLabel: 'Enrol',
  },
};

// Public, safe view of the registry (no server-only hints) for the frontend.
function publicRegistry() {
  const out = {};
  for (const k of Object.keys(MODULES)) {
    const m = MODULES[k];
    out[k] = { key: m.key, label: m.label, plural: m.plural, nav: m.nav, tagline: m.tagline, icon: m.icon, categories: m.categories, fields: m.fields, linkLabel: m.linkLabel };
  }
  return out;
}

const isModule = (k) => Object.prototype.hasOwnProperty.call(MODULES, k);

module.exports = { MODULES, publicRegistry, isModule };
