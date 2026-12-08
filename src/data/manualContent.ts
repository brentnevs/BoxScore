export type ManualSectionId =
  | 'quickstart'
  | 'design'
  | 'access'
  | 'roster'
  | 'schedule'
  | 'scoring'
  | 'branding'
  | 'sharing';

export interface ManualStep {
  heading: string;
  where?: string;
  actions: string[];
}

export interface ManualFaq {
  question: string;
  answer: string;
}

export interface ManualChecklistItem {
  phase: string;
  task: string;
}

export interface ManualSection {
  id: ManualSectionId;
  number: string;
  title: string;
  subtitle: string;
  summary: string;
  whereToStart: string;
  checklist?: ManualChecklistItem[];
  steps: ManualStep[];
  whatHappensAuto: string[];
  tips: string[];
  faqs?: ManualFaq[];
}

export const MANUAL_SECTIONS: ManualSection[] = [
  {
    id: 'quickstart',
    number: '01',
    title: 'Quick-Start Guide',
    subtitle: 'Read these steps first if you are brand new to ScoreBox.',
    summary:
      'Build and customize your entire tournament for free first. Once your format, teams, colors, logos, tiebreakers, and times look right, unlock your event and share your live link.',
    whereToStart: 'Home Page > Make Your Tournament',
    checklist: [
      {
        phase: '1. Build Free',
        task: 'Pick your format, team count, courts, colors, and tiebreakers, then click Preview Tournament Setup.',
      },
      {
        phase: '2. Customize',
        task: 'Open Convenor Studio in the preview to customize teams, logos, gyms, days, rules, and match times. Click Save Draft.',
      },
      {
        phase: '3. Go Live',
        task: 'Sign in with Google, complete your plan or code, and click Upload Live.',
      },
      {
        phase: '4. Prep Day 1',
        task: 'Download a safety .json backup, print sheets with Export PDF, and send coaches the Share Link.',
      },
      {
        phase: '5. Score Live',
        task: 'Tap any match to save Live (In Progress) scores, then mark Final Result when done.',
      },
    ],
    steps: [
      {
        heading: 'Test and customize everything free before paying',
        where: 'Home Page > Make Your Tournament > Preview Tournament Setup',
        actions: [
          'Click **Make Your Tournament** (or **Build & Preview Setup**) on the home page.',
          'Set your tournament name, format, team count (2 to 64 teams), courts, colors, logo, and tiebreakers.',
          'Click **Preview Tournament Setup** to open your real tournament site for free.',
          'Open **Convenor Studio (Preview)** to customize teams, team logos, days, match times, and rules. Click **Save Draft** anytime.',
        ],
      },
      {
        heading: 'Pick a plan when you are ready to publish live',
        where: 'Design Studio > Choose Plan & Pay',
        actions: [
          '**Individual Tournament Pass** ($300 default per event): Run standalone events without an organization license.',
          '**League Member Pass (With Licensing Code)** ($80 default per event): Enter a code given by your league or school association.',
          '**Annual Organization License** ($1,200/year default): Gives member hosts the $80 rate and includes **hand-testing of your tiebreaker and format** before any tournament.',
        ],
      },
      {
        heading: 'Share one live link with families and coaches',
        where: 'Tournament Header > Share Link',
        actions: [
          'After publishing live, click **Share Link** at the top of your tournament.',
          'Send that link to parents, coaches, and players. Spectators never need to sign in.',
          'Only you and the co-convenor emails you add can edit scores or tournament settings.',
        ],
      },
    ],
    whatHappensAuto: [
      'Pools, crossover games, and playoff brackets build automatically from your chosen format and team count.',
      'Standings and tiebreakers recalculate the moment you mark a match Final Result.',
      'Playoff winners and losers advance into their next bracket slots automatically.',
    ],
    tips: [
      'Score entry stays locked during Setup Preview so organizers cannot accidentally enter practice scores.',
      'Lost your link? Open the home page, sign in with Google, and click My Tournaments.',
    ],
  },
  {
    id: 'design',
    number: '02',
    title: 'Design, Preview & Pay',
    subtitle: 'Customize your initial setup in Design Studio, save drafts, and publish live.',
    summary:
      'Design Studio lets you customize your tournament name, courts, format, tiebreakers, logo, and colors before paying. You can refine any of these settings later in Convenor Studio too.',
    whereToStart: 'Home Page > Make Your Tournament',
    steps: [
      {
        heading: 'Customize 01. Event Details & Courts',
        where: 'Design Studio > 01. Event Details & Courts',
        actions: [
          'Type your **Tournament Name**, **Division / Subtitle**, **Tournament Dates**, **Host School / Venue**, and **City / Location**.',
          'In **Courts / Gyms (comma-separated)**, type each court or gym separated by commas (for example: Main Gym A, Main Gym B, Small Gym).',
        ],
      },
      {
        heading: 'Customize 02. Competition Format & Tiebreakers',
        where: 'Design Studio > 02. Competition Format & Tiebreakers',
        actions: [
          'Choose from 8 tournament structures (such as **Pool Play -> Bracket**, **Power Pools -> Bracket**, **Pools -> Full Placement Brackets**, or **Double-Elimination Bracket**).',
          'Set **Teams (2-64)**, **Pools (1-8)**, **Pool Sets** (Best of 3 or 5), and **Playoff Sets**.',
          'Toggle **Include Consolation Bracket** and **Include Bronze Medal Match** on or off.',
          'Pick **OFSAA Default**, **OVA Default**, or another preset, or click **Customize Steps** to build your own standings points and tiebreaker sequence.',
        ],
      },
      {
        heading: 'Customize 03. Tournament Logo and Palette',
        where: 'Design Studio > 03. Tournament Logo and Palette',
        actions: [
          'Select any preset palette card, or click the **Primary** and **Accent** color squares to choose any custom colors.',
          'Click **Upload Tournament Logo** to add your school, club, or event graphic (or click **Remove** to clear it).',
          'Check the live preview card on the right to see your header bar, dates, venue, and colors.',
        ],
      },
      {
        heading: 'Preview free and save your draft',
        where: 'Design Studio > Right Card > Preview Tournament Setup',
        actions: [
          'Click **Preview Tournament Setup** to test your live tournament screens for free.',
          'Open **Convenor Studio (Preview)** to add real teams, team logos, rules, and match times.',
          'Click **Save Draft** in the blue preview banner so your work stays saved locally across checkout.',
        ],
      },
      {
        heading: 'Pay or enter a code, then upload live',
        where: 'Design Studio > Choose Plan & Pay',
        actions: [
          'Click **Sign in with Google** (or **Choose Plan & Pay** if signed in).',
          'Choose **Individual Tournament Pass**, **League Member Pass (With Licensing Code)** (type your code and click **Verify**), or **Annual Organization License**.',
          'Pay by **Credit / Debit Card** (when enabled), **Interac e-Transfer** to **brent.nevills@gmail.com** (use **Copy Email** and **Copy Memo**), or **Cheque / Mail**.',
          'Once unlocked, open **Saved Preview Drafts** under **My Tournaments** and click **Upload Live**.',
        ],
      },
    ],
    whatHappensAuto: [
      'Your preview setup auto-saves in your browser so refreshing the page will not lose your draft.',
      'Submitting an e-Transfer or Cheque request shows a pending status notice in My Tournaments until confirmed.',
    ],
    tips: [
      'Already have tournament credits or an active license? Click Upload Tournament Live right inside the blue preview banner.',
      'Want to keep editing a saved preview later? Click Resume Preview under Saved Preview Drafts.',
    ],
  },
  {
    id: 'access',
    number: '03',
    title: 'Signing In & Co-Convenors',
    subtitle: 'Log in from any device, fix blocked popups, and customize scorekeeper permissions.',
    summary:
      'Spectators never log in. Organizers sign in with Google from the home page, Design Studio, or inside any shared tournament link, and can grant or revoke access for site convenors anytime.',
    whereToStart: 'Home Page > Sign in with Google | Or press Ctrl+Shift+A inside any event',
    steps: [
      {
        heading: 'Open your existing tournaments',
        where: 'Home Page or Design Studio > My Tournaments',
        actions: [
          'Click **Sign in with Google** on the home page or in Design Studio.',
          'Click **My Tournaments** in the top bar to see all your live events and **Saved Preview Drafts**.',
          'Click **Edit & Score** on any tournament card to open it with full convenor access.',
        ],
      },
      {
        heading: 'Sign in directly inside a shared link at the gym',
        where: 'Inside a Live Tournament > Press Ctrl+Shift+A (Windows) or Cmd+Shift+A (Mac)',
        actions: [
          'Open your tournament link on any phone, tablet, or gym laptop.',
          'Press **Ctrl+Shift+A** (Windows/Linux) or **Cmd+Shift+A** (Mac) to open **Tournament Convenor Access**.',
          'Click **Sign in with Google**. If your email is the owner or an added co-convenor, **Convenor Studio** appears right away.',
        ],
      },
      {
        heading: 'Fix a blocked sign-in popup',
        where: 'Red Sign-In Alert Box > Use Redirect Sign-In Instead',
        actions: [
          'If a school network or tablet blocks Google popups, a red notice will appear.',
          'Click **Use Redirect Sign-In Instead** inside that notice.',
          'Finish signing into Google on the full page and you will return straight to ScoreBox.',
        ],
      },
      {
        heading: 'Add or remove co-convenors and court role labels',
        where: 'Convenor Studio > 4. Branding, Format & Tiebreakers > Convenor Access & Co-Convenors',
        actions: [
          'Open **Convenor Studio > 4. Branding, Format & Tiebreakers**.',
          'Scroll to **Convenor Access & Co-Convenors**.',
          'Enter a helper exact Google email address and an optional role label (such as Court 2 or Gym B Convenor).',
          'Click **Grant Co-Convenor Access**. Click **Revoke** then **Confirm** anytime to remove access.',
        ],
      },
    ],
    whatHappensAuto: [
      'Everyone who is not signed in as an owner or co-convenor sees read-only Spectator Mode.',
      'Adding or removing a co-convenor email works immediately across all devices.',
    ],
    tips: [
      'Ask helpers for the exact Gmail or Google Workspace email they use on their device.',
      'If you sign in on a shared scorer laptop at a gym, click Sign Out in the header when finished.',
    ],
  },
  {
    id: 'roster',
    number: '04',
    title: 'Customize Teams, Logos & Seeds',
    subtitle: 'Customize every team name, nickname, division, logo, color, pool, and seed.',
    summary:
      'Every team slot can be customized inside Convenor Studio under 1. Teams & Seeding. Reorder seeds, swap pool slots, upload custom logos, pick team colors, and toggle Confirmed vs Pending status.',
    whereToStart: 'Convenor Studio > 1. Teams & Seeding',
    steps: [
      {
        heading: 'Add a team or open any team card to edit',
        where: '1. Teams & Seeding > Edit or Add Team',
        actions: [
          'Open **Convenor Studio > 1. Teams & Seeding**.',
          'Click **Edit** on any team card to customize an existing slot, or click **Add Team** to expand your draw.',
          'Type **Team / School / Club Name**, optional **Team Nickname / Mascot** (like Falcons or Storm), and pick or type a custom **Division / Region / League**.',
        ],
      },
      {
        heading: 'Customize seed number, pool, and pool position',
        where: 'Team Editor Modal > Seeding & Pool Placement',
        actions: [
          'Use **Tournament Seed #** to change a team overall seed (ScoreBox swaps draw positions cleanly).',
          'Use **Pool** and **Pool Position** to move a team into another pool or slot.',
          'Toggle **Team is Confirmed / Active in Draw** on to mark them **Confirmed**, or uncheck it to show **Pending (TBD)**.',
        ],
      },
      {
        heading: 'Customize team logo and team color',
        where: 'Team Editor Modal > Team Logo & Team Color',
        actions: [
          'Click **Click to Upload Team Logo (PNG, JPG, WebP, SVG)** (auto-resized up to 15 MB) OR paste a direct image URL.',
          'Click **Remove Logo** anytime if you want to clear it back to a monogram badge.',
          'Under **Team Color**, tap any preset color swatch OR click the color square to pick any custom hex color.',
          'Click **Save Team** (or **Add Team**) when finished. You can also click **Reset TBD** or **Delete** in the bottom left.',
        ],
      },
      {
        heading: 'Load sample teams for quick testing',
        where: 'Convenor Studio Banner > Populate Sample Teams',
        actions: [
          'Click **Populate Sample Teams** (then click again to confirm) to fill your draw with realistic sample teams.',
          'Later, edit over them or reset under **5. Backup, Reset & Delete**.',
        ],
      },
    ],
    whatHappensAuto: [
      'Moving a team to a new pool slot or seed updates schedules and matchups automatically.',
      'Editing a team name, logo, or color updates Pool Standings, Schedule & Scores, Playoff Brackets, and PDFs instantly.',
    ],
    tips: [
      'Keep school/team names clear and concise so mobile scoreboards and bracket boxes stay clean.',
      'Use the search box in 1. Teams & Seeding to find any school, division, or pool quickly.',
    ],
  },
  {
    id: 'schedule',
    number: '05',
    title: 'Customize Courts, Days & Times',
    subtitle: 'Customize court names, day tab labels, time waves, breaks, and individual game times.',
    summary:
      'Use 3. Courts, Days & Times to customize your court list, rename tournament days, and auto-fill match times across waves with breaks. You can also edit any single match time inline.',
    whereToStart: 'Convenor Studio > 3. Courts, Days & Times',
    steps: [
      {
        heading: 'Customize court and gym names',
        where: '3. Courts, Days & Times > Courts / Venues',
        actions: [
          'Add new courts/gyms (for example: Main Gym North, Main Gym South, Aux Gym).',
          'Rename or delete existing courts anytime.',
          'Click **Auto-Distribute Courts** (and confirm) to balance matches evenly across your court list.',
        ],
      },
      {
        heading: 'Customize tournament day titles and tab labels',
        where: '3. Courts, Days & Times > Tournament Days',
        actions: [
          'Edit each day **Full Label** (shown in page headers, like Day 1 Pool Play).',
          'Edit each day **Short Label** (shown on schedule day tabs, like Fri Nov 20).',
        ],
      },
      {
        heading: 'Customize start times across a full day with Batch Time Generator',
        where: '3. Courts, Days & Times > Batch Time Generator',
        actions: [
          'Select the **Target Day** or **Stage** you want to schedule.',
          'Set your **Opening Start Time** (like 8:30 AM) and **Match Interval** in minutes (like 60 or 75).',
          'Choose court rotation and optional **Lunch / Break Windows**, preview the schedule, and apply.',
        ],
      },
      {
        heading: 'Customize a single match time, day, or court',
        where: '3. Courts, Days & Times (inline time boxes) | Or Match Editor',
        actions: [
          'To change just one game time quickly, click inside its time box, type the new time (such as 2:45 PM), and press **Enter** or click outside the box.',
          'To change a match court, day, or notes, click the match to open the **Match Editor** and expand **Schedule, Court, Teams & Notes**.',
        ],
      },
    ],
    whatHappensAuto: [
      'All court, day, and time updates appear right away on Schedule & Scores for families and coaches.',
      'Spectators can filter Schedule & Scores by Day, Court, Pool, or school search.',
    ],
    tips: [
      'Always press Enter or click outside an inline time box so the edit saves.',
      'Leave a 15 to 30 minute buffer before playoff rounds in case pool play or 3-set matches run long.',
    ],
  },
  {
    id: 'scoring',
    number: '06',
    title: 'Scoring, Custom Matches & Overrides',
    subtitle: 'Score live matches, change set lengths, add custom games, and override bracket teams.',
    summary:
      'Enter scores live during play, switch match lengths between 1x15, Bo3, and Bo5, insert custom exhibition or tiebreaker games, or manually override teams and notes inside any match.',
    whereToStart: 'Convenor Studio > 2. Scores & Matches | Or tap any match card',
    steps: [
      {
        heading: 'Open any match to score',
        where: '2. Scores & Matches | Schedule & Scores | Playoff Brackets',
        actions: [
          'Make sure you are signed in as a convenor.',
          'Click any match inside **2. Scores & Matches**, **Schedule & Scores**, or **Playoff Brackets**.',
          'The **Match Editor** window opens.',
        ],
      },
      {
        heading: 'Post live scores while play is underway',
        where: 'Match Editor > Live (In Progress) > Save Live Update',
        actions: [
          'Keep the status set to **Live (In Progress)**.',
          'Use **+** / **-**, type set scores directly, or tap **25** (or **15**) to fill winning set scores quickly.',
          'Click **Save Live Update** to push live points to spectators without closing the Match Editor, or click **Save Live & Close**.',
        ],
      },
      {
        heading: 'Mark Final when the match finishes',
        where: 'Match Editor > Final Result > Save Final & Close',
        actions: [
          'Click **Final Result** near the top of the Match Editor once the match is over.',
          'Click **Save Final & Close**.',
          'Pool standings update right away and playoff winners/losers move into their next match automatically.',
        ],
      },
      {
        heading: 'Customize set length or add extra custom matches',
        where: 'Match Editor (1x15 / Bo3 / Bo5) | 2. Scores & Matches > Add Custom Match',
        actions: [
          'Inside any Match Editor, click **1x15** (15-point challenge set), **Bo3**, or **Bo5** to customize that match length.',
          'To insert a brand new game, open **2. Scores & Matches** and click **Add Custom Match**.',
          'Pick the stage (including **15-Pt Challenge / Tiebreaker**), pool, label, day, time, court, best-of length, and both teams.',
        ],
      },
      {
        heading: 'Customize match teams, court, notes, or clear scores',
        where: 'Match Editor > Schedule, Court, Teams & Notes | Or Confirm Clear',
        actions: [
          'Expand **Schedule, Court, Teams & Notes** inside the Match Editor to change **Tournament Day**, **Start Time**, **Court**, manually override **Team 1** or **Team 2** (for byes or forfeits), or add a **Match Note**.',
          'Need to undo a score? Reopen the match, switch back to **Live (In Progress)** or click **Clear** then **Confirm Clear** to reset it to Pending.',
        ],
      },
      {
        heading: 'Manually override pool rankings at any time',
        where: 'Pool Standings > Override Ranks (on any Pool or Re-Pool card)',
        actions: [
          'Open the **Pool Standings** tab while signed in as a convenor, then click **Override Ranks** at the top-right of any Pool or Stage 2 Re-Pool card.',
          'You can override finish positions at any time (even if matches are still pending, no tie exists, or a forfeit/disqualification happened). Use the **Up / Down arrows** or the **#1..#N** rank dropdown beside any team to set the exact order.',
          'Click **Save Manual Rankings**. Every team immediately receives your custom rank, and Re-Pools, Playoff Brackets, and PDF reports update right away.',
          'To undo your override anytime, click **Edit Manual Ranks** (or **Edit Order**) and click **Reset to Auto Standings** (or **Reset to Auto**).',
        ],
      },
    ],
    whatHappensAuto: [
      'Matches marked Live (In Progress) show a LIVE indicator to spectators without changing Final standings yet.',
      'Marking Quarterfinals or Semifinals Final moves winners and consolation teams automatically.',
      'Saving a Manual Pool Ranking override immediately advances your custom top seeds into Re-Pools and Playoff Brackets.',
    ],
    tips: [
      'Wait until the match is completely done before clicking Final Result.',
      'Between sets at a busy court, tap Save Live Update and leave the Match Editor open on your device.',
      'Manual Pool Ranking overrides can be edited or reset at any moment with zero data loss.',
    ],
  },
  {
    id: 'branding',
    number: '07',
    title: 'Customize Branding, Formats & Tiebreakers',
    subtitle: 'Full guide to customizing colors, logos, tournament formats, tiebreakers, and rules.',
    summary:
      'Almost every part of your tournament can be tailored in 4. Branding, Format & Tiebreakers: event details, custom hex colors, logo, competition structure, standings points, 15 tiebreaker metrics, and public rules.',
    whereToStart: 'Convenor Studio > 4. Branding, Format & Tiebreakers',
    steps: [
      {
        heading: 'Customize tournament details and header logo',
        where: '4. Branding, Format & Tiebreakers > Tournament Info & Brand Logo',
        actions: [
          'Edit **Tournament Name**, **Division / Subtitle**, **Host School / Main Venue**, **City / Location**, **Dates**, **Division**, and **Year**.',
          'Under **Tournament Logo (Header & PDF Reports)**, upload an image file, paste a public image URL, or click **Remove**.',
          'Click **Save Tournament Details**.',
        ],
      },
      {
        heading: 'Customize tournament colors and live theme',
        where: '4. Branding, Format & Tiebreakers > Color Palette Studio',
        actions: [
          'Click any preset palette card, OR customize **Primary Brand Color** and **Accent Highlight Color** using the color squares or typing exact hex codes (such as #0B2341).',
          'Check the **Theme Preview** bar to verify readability.',
          'Click **Apply Color Palette**. Your colors update across all live tabs and exported PDF reports.',
        ],
      },
      {
        heading: 'Customize competition format and draw structure',
        where: '4. Branding, Format & Tiebreakers > Tournament Format & Draw Structure Builder',
        actions: [
          'Select any of the 8 formats (Pool Play -> Bracket, Pools -> Re-Pools -> Bracket, Power Pools -> Bracket, Placement Brackets, Single/Double Elimination, Round-Robin, or Custom).',
          'Adjust **Total Teams (2-64)**, **Pools (1-8)**, **Pool Play Best Of**, **Playoff Best Of**, **Top Advance / Pool**, **Champ Re-Pools**, and **Pool Play Days**.',
          'Toggle **Include Consolation Bracket** (or **Silver / Placement Bracket**), **Consolation Tier** (Next 1 / Pool or Next 2 / Pool), **Include Bronze / 3rd Place Match**, and **Preserve existing confirmed teams & logos**.',
          'Click **Apply Format & Rebuild Schedule**, then **Confirm Rebuild Schedule** (do this before entering real match scores).',
        ],
      },
      {
        heading: 'Customize standings points and every tiebreaker rule',
        where: 'Pool Standings > Edit Tiebreakers | Rules & Info > Edit Rules | 4. Branding, Format & Tiebreakers > Standings Points & Tiebreaker Rules',
        actions: [
          'Jump straight to the editor from **Pool Standings > Edit Tiebreakers**, **Rules & Info > Edit Rules**, or **4. Branding, Format & Tiebreakers > Standings Points & Tiebreaker Rules** (all editing controls are open automatically).',
          'Pick a quick preset like **OFSAA Default** or **OVA Default**, OR choose your primary **Points System** (**Match Wins**, **2 pts/win**, **3-2-1-0 Set Points**, or **Points Per Set Won**).',
          'Reorder, add, or remove criteria right away: use the **#1..#N Priority** dropdown or **Up / Down arrows** to set order, click **In Tie**, **Pool**, or **Tournament** on each step to set scope, use **Add Tiebreaker Step** or **Browse All 15 Metrics** to pick criteria, or click the trash icon to remove one.',
          'Under **Multi-Way Ties (3+ Teams)**, pick **Re-start from Step 1 (OFSAA / USAV)** or **Continue Sequentially (OVA)**, adjust partial separation or 3+ team playoff advisories, then click **Save Tiebreaker Rules**.',
        ],
      },
      {
        heading: 'Customize the public Rules & Info page',
        where: '4. Branding, Format & Tiebreakers > Rules & Tournament Info Page',
        actions: [
          'Edit the **Rules Title**, **External Rules URL (Optional)** (to link a PDF rules package), and **Notice Banner**.',
          'Edit existing rule headings and paragraphs, click the trash icon to remove unneeded ones, or click **+ Add Rule** to add custom sections.',
          'Click **Save Rules Page Content**. Everything updates live under the public **Rules & Info** tab and header **Rules** button.',
        ],
      },
    ],
    whatHappensAuto: [
      'The Rules & Info tab reads your saved tiebreaker sequence automatically so coaches always see the exact official order.',
      'When two or more teams tie in a pool, Pool Standings displays a clear explanation showing how the tie resolved.',
    ],
    tips: [
      'Update logos, colors, and rules anytime during the tournament without affecting match scores.',
      'Annual Organization Licenses include hand-testing of your tiebreaker and format prior to any tournament. Email brent.nevills@gmail.com anytime.',
    ],
  },
  {
    id: 'sharing',
    number: '08',
    title: 'Sharing, PDFs, Backups & FAQ',
    subtitle: 'Share spectator links, customize PDF packets, save JSON backups, and solve issues fast.',
    summary:
      'Share read-only live links, choose which sections appear in your printable PDFs, download full JSON backups, and check quick answers to common questions.',
    whereToStart: 'Header (Share Link / Export PDF) | Convenor Studio > 5. Backup, Reset & Delete',
    steps: [
      {
        heading: 'Copy your Shareable Spectator Link',
        where: 'Header > Share Link | Convenor Studio > Copy Link',
        actions: [
          'Click **Share Link** in the header or **Copy Link** inside **Convenor Studio**.',
          'Paste the URL into coach emails, group chats, or gym QR code posters.',
          'Parents and players can watch live standings and schedules without logging in.',
        ],
      },
      {
        heading: 'Customize and download printable PDF packets',
        where: 'Header > Export PDF',
        actions: [
          'Click **Export PDF** in the top tournament header.',
          'Check or uncheck which sections to include (**Pool Standings**, **Re-Pools**, **Championship Bracket**, **Consolation Bracket**, **Set Scores**).',
          'Click download for a branded PDF file (using your custom logo and colors) or use **Print View** for gym walls.',
        ],
      },
      {
        heading: 'Save or restore a JSON backup file',
        where: 'Convenor Studio > 5. Backup, Reset & Delete > Download Backup (.json)',
        actions: [
          'Once your teams, logos, colors, rules, and times are ready, click **Download Backup (.json)**.',
          'Keep that file on your computer. If anything is ever changed by mistake, upload or paste that file into **Restore Backup** to revert.',
        ],
      },
      {
        heading: 'Reset for next season or delete an old event',
        where: 'Convenor Studio > 5. Backup, Reset & Delete',
        actions: [
          'Click **Reset Tournament to Blank Skeleton** to clear teams and scores while keeping your structure.',
          'Only click **Delete Tournament Permanently** when you want an old event completely removed.',
        ],
      },
    ],
    whatHappensAuto: [
      'Live Sync updates spectator phones automatically when you save scores, colors, rules, or times.',
      'A JSON backup saves every team, logo, score, court, time, custom tiebreaker, rule, and color in one file.',
    ],
    tips: [
      'Download a fresh JSON backup right after finishing customization, and another one right after pool play ends.',
      'Need help anytime? Email brent.nevills@gmail.com.',
    ],
    faqs: [
      {
        question: 'I opened my tournament link. Why do I not see Convenor Studio or edit buttons?',
        answer:
          'Public links open in read-only Spectator Mode. Press Ctrl+Shift+A (Windows) or Cmd+Shift+A (Mac) and click Sign in with Google with the owner email or an added co-convenor email.',
      },
      {
        question: 'Google Sign-In says popup blocked or closes right away. How do I sign in?',
        answer:
          'Click Use Redirect Sign-In Instead inside the red sign-in banner. It opens Google in the same window so popup blockers will not stop you.',
      },
      {
        question: 'I accidentally marked a match Final Result too early. Can I undo it?',
        answer:
          'Yes. Click the match, switch it back to Live (In Progress) or click Clear then Confirm Clear, and save. Standings and brackets automatically undo.',
      },
      {
        question: 'I paid or entered a code. How do I publish my Saved Preview Draft?',
        answer:
          'Open Design Studio > My Tournaments, find your event under Saved Preview Drafts, and click Upload Live (or click Resume Preview and then Upload Tournament Live).',
      },
      {
        question: 'How do tiebreaker play-in games (15-point challenge matches) work?',
        answer:
          'When a pool tie needs a play-in match (such as a 3-way tie or playoff cutoff), open the Pool Standings tab while signed in and click Schedule 15-Pt Challenge in the amber tiebreaker bar. For 3-way ties, ScoreBox pre-fills Game 1 between the lower two tied teams (giving the top-ratio team the first bye), then lets you schedule the final against the bye team. You can also add one from Convenor Studio > 2. Scores & Matches > Add Custom Match by setting Stage / Type to 15-Pt Challenge / Tiebreaker. Pick both teams, choose Winner Placed At (e.g., 2nd Place), set the day, time, and court, then score it to 15 (win by 2) and mark Final Result to automatically update standings and advance the winner into the bracket.',
      },
      {
        question: 'Can I manually override pool rankings at any time (for forfeits, coach agreements, or special rules)?',
        answer:
          'Yes. Open Pool Standings while signed in and click Override Ranks at the top-right of any Pool or Stage 2 Re-Pool card. Move teams with the Up/Down arrows or #1..#N rank dropdowns and click Save Manual Rankings. This works at any time whether matches are finished or still pending, immediately updates Re-Pools, Playoff Brackets, and PDF exports, and can be undone anytime by clicking Reset to Auto Standings.',
      },
    ],
  },
];
