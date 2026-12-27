# Case Research Club: sitemap

Status: all pages below are built. Content is sample content until executives replace it in `/admin`.

## Access

| Level | Who | Access |
|---|---|---|
| Visitor | Anyone | Public pages and published case studies |
| Registered | Anyone who signs up, with any email | Full competition calendar, beginner resources, case titles and summaries |
| Member | Approved by an executive | Full cases, decks, recordings, AI tools, writing case studies |
| Alumni | Former members | Same as members, with a smaller AI allowance |
| Admin | Executives | Admin area, by role |

Any email is accepted, so an email address does not prove that someone studies at BUP. The membership form asks for
student ID, department and batch, and an executive checks them before approving.

Admins are set through `ADMIN_EMAILS`, or by another admin. Run `npm run bootstrap` to create accounts for new addresses in
`ADMIN_EMAILS` before anyone else can register them. Sign-up on the live site opens once `RESEND_API_KEY` and `EMAIL_FROM` are set.

## Public

| Page | URL | Status |
|---|---|---|
| Home | `/` | Built |
| Case studies | `/case-studies` | Built |
| Case study | `/case-studies/[slug]` | Built |
| About | `/about` | Built |
| Achievements | `/achievements` | Built |
| Events, event detail, registration | `/events`, `/events/[event]`, `/events/[event]/register` | Built |
| Executive committee, members, profile | `/people/committee`, `/people/members`, `/people/[name]` | Built |
| Partner with us | `/partners` | Built |
| Contact | `/contact` | Built |
| Join | `/join` | Built |
| Privacy and content policy | `/policies` | Built |

## Case studies and casebank

| | Case studies | Casebank |
|---|---|---|
| Written by | Club members | Mostly competition organisers |
| Readers | Everyone | Members (registered users see summaries) |
| Shows | Author, topic, insight, article | Competition, organiser, year, source, usage terms |

Case study workflow: member drafts at `/case-studies/write`, submits, an executive reviews, then it is published with
the author's name. Drafts and review notes are private.

Every casebank entry must record its original source and permission. Entries without clear permission show only a
summary and a link to the source.

## Competitions and casebank

| Page | URL | Access |
|---|---|---|
| Calendar | `/competitions` | Visitor: next few. Registered: all |
| Competition detail and prep kit | `/competitions/[name]` | Prep kit: member |
| Browse and case detail | `/casebank`, `/casebank/[case]` | Registered: summary. Member: full |
| Resources | `/casebank/resources` | Registered: beginner items |
| Sessions | `/casebank/sessions` | Registered: listing. Member: recordings |
| Ask the casebank | `/casebank/ask` | Member |
| Practice and feedback | `/casebank/practice`, `/casebank/practice/[attempt]` | Member, private |
| Contribute | `/casebank/contribute` | Member |

## Accounts

`/login`, `/dashboard`, `/dashboard/profile`, `/dashboard/activity` (includes case study drafts)

## Admin

`/admin`, `/admin/members`, `/admin/events`, `/admin/competitions`, `/admin/casebank`, `/admin/case-studies`,
`/admin/enquiries`, `/admin/content`, `/admin/ai`

## Build order

1. Public site
2. Accounts, approvals, competitions, casebank, case study submissions
3. AI: matching, then Ask the casebank, then Practice
