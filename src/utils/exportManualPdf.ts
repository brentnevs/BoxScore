import { jsPDF } from 'jspdf';
import { MANUAL_SECTIONS, ManualSection } from '../data/manualContent';

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = 48;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const TOP_Y = 58;
const BOTTOM_Y = PAGE_H - 50;

// Restrained Corporate Ink Palette
const INK_NAVY: [number, number, number] = [11, 35, 65];
const INK_STEEL: [number, number, number] = [30, 64, 118];
const INK_BODY: [number, number, number] = [30, 41, 59];
const INK_MUTED: [number, number, number] = [100, 116, 139];
const RULE_DARK: [number, number, number] = [15, 39, 70];
const RULE_MED: [number, number, number] = [148, 163, 184];
const RULE_LIGHT: [number, number, number] = [203, 213, 225];
const RULE_HAIR: [number, number, number] = [226, 232, 240];
const FILL_HEADER: [number, number, number] = [241, 245, 249];
const FILL_ZEBRA: [number, number, number] = [248, 250, 252];
const WHITE: [number, number, number] = [255, 255, 255];

interface StyledToken {
  text: string;
  bold: boolean;
}

interface WrappedLine {
  tokens: StyledToken[];
}

function parseInlineBold(text: string): StyledToken[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  const tokens: StyledToken[] = [];
  parts.forEach((part) => {
    if (!part) return;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      tokens.push({ text: part.slice(2, -2), bold: true });
    } else {
      tokens.push({ text: part, bold: false });
    }
  });
  return tokens;
}

function wrapRichText(
  doc: jsPDF,
  rawText: string,
  maxWidth: number,
  fontSize: number
): WrappedLine[] {
  doc.setFontSize(fontSize);
  const segments = parseInlineBold(rawText);
  const words: StyledToken[] = [];

  segments.forEach((seg) => {
    const chunks = seg.text.split(/(\s+)/);
    chunks.forEach((chunk) => {
      if (!chunk) return;
      if (/^\s+$/.test(chunk)) {
        words.push({ text: ' ', bold: false });
      } else {
        words.push({ text: chunk, bold: seg.bold });
      }
    });
  });

  const lines: WrappedLine[] = [];
  let currentLine: StyledToken[] = [];
  let currentWidth = 0;

  const measureToken = (tok: StyledToken): number => {
    doc.setFont('helvetica', tok.bold ? 'bold' : 'normal');
    return doc.getTextWidth(tok.text);
  };

  words.forEach((tok) => {
    if (tok.text === ' ' && currentLine.length === 0) {
      return;
    }
    const w = measureToken(tok);
    if (currentLine.length > 0 && tok.text !== ' ' && currentWidth + w > maxWidth) {
      while (currentLine.length > 0 && currentLine[currentLine.length - 1].text === ' ') {
        currentLine.pop();
      }
      if (currentLine.length > 0) {
        lines.push({ tokens: currentLine });
      }
      currentLine = [tok];
      currentWidth = w;
    } else {
      currentLine.push(tok);
      currentWidth += w;
    }
  });

  while (currentLine.length > 0 && currentLine[currentLine.length - 1].text === ' ') {
    currentLine.pop();
  }
  if (currentLine.length > 0) {
    lines.push({ tokens: currentLine });
  }

  return lines.length > 0 ? lines : [{ tokens: [] }];
}

function drawRichLines(
  doc: jsPDF,
  lines: WrappedLine[],
  startX: number,
  startY: number,
  lineHeight: number,
  fontSize: number,
  normalColor: [number, number, number] = INK_BODY,
  boldColor: [number, number, number] = INK_NAVY
): void {
  doc.setFontSize(fontSize);
  lines.forEach((line, idx) => {
    let cursorX = startX;
    const y = startY + idx * lineHeight;
    line.tokens.forEach((tok) => {
      doc.setFont('helvetica', tok.bold ? 'bold' : 'normal');
      const col = tok.bold ? boldColor : normalColor;
      doc.setTextColor(col[0], col[1], col[2]);
      doc.text(tok.text, cursorX, y);
      cursorX += doc.getTextWidth(tok.text);
    });
  });
}

function drawPlainLines(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
  style: 'normal' | 'bold' = 'normal',
  color: [number, number, number] = INK_BODY
): number {
  doc.setFont('helvetica', style);
  doc.setFontSize(fontSize);
  doc.setTextColor(color[0], color[1], color[2]);
  const lines: string[] = doc.splitTextToSize(text, maxWidth);
  lines.forEach((ln, idx) => {
    doc.text(ln, x, y + idx * lineHeight);
  });
  return lines.length * lineHeight;
}

function renderManualDocument(
  sections: ManualSection[],
  tocPageMap?: Record<string, number>
): { doc: jsPDF; sectionStartPages: Record<string, number> } {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  doc.setProperties({
    title: 'ScoreBox Convenor Operations Manual',
    subject: 'Standard operating procedures and customization guide for ScoreBox tournaments',
    creator: 'ScoreBox Athletic Operations',
  });

  const sectionStartPages: Record<string, number> = {};
  let y = TOP_Y;

  const drawRunningHeader = (rightLabel = 'CONVENOR OPERATIONS MANUAL') => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(INK_MUTED[0], INK_MUTED[1], INK_MUTED[2]);
    doc.text('SCOREBOX ATHLETIC OPERATIONS', MARGIN_X, 32);

    doc.setFont('helvetica', 'normal');
    doc.text(rightLabel, PAGE_W - MARGIN_X, 32, { align: 'right' });

    doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
    doc.setLineWidth(0.6);
    doc.line(MARGIN_X, 40, PAGE_W - MARGIN_X, 40);
  };

  const startNewPage = (headerLabel?: string) => {
    doc.addPage('letter', 'portrait');
    drawRunningHeader(headerLabel);
    y = TOP_Y;
  };

  const ensureSpace = (needed: number, headerLabel?: string) => {
    if (y + needed > BOTTOM_Y) {
      startNewPage(headerLabel);
    }
  };

  // =========================================================
  // PAGE 1: EXECUTIVE MASTHEAD, CONTROL GRID & CONTENTS INDEX
  // =========================================================
  const drawCoverPage = () => {
    // Architectural double top rule
    doc.setFillColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.rect(MARGIN_X, 36, CONTENT_W, 3, 'F');
    doc.setDrawColor(RULE_MED[0], RULE_MED[1], RULE_MED[2]);
    doc.setLineWidth(0.5);
    doc.line(MARGIN_X, 42, PAGE_W - MARGIN_X, 42);

    // Formal corporate eyebrow + square monogram mark
    doc.setDrawColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.setLineWidth(1.1);
    doc.rect(MARGIN_X, 55, 20, 20, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.text('SB', MARGIN_X + 10, 68, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(INK_STEEL[0], INK_STEEL[1], INK_STEEL[2]);
    doc.text('SCOREBOX ATHLETIC OPERATIONS', MARGIN_X + 28, 63);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(INK_MUTED[0], INK_MUTED[1], INK_MUTED[2]);
    doc.text('TOURNAMENT ADMINISTRATION & CUSTOMIZATION STANDARD', MARGIN_X + 28, 74);

    // Document Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.text('Convenor Operations Manual', MARGIN_X, 108);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(INK_BODY[0], INK_BODY[1], INK_BODY[2]);
    doc.text(
      'Step-by-step operating procedures for building, customizing, scheduling, scoring, and supporting live events.',
      MARGIN_X,
      126
    );

    // Document Control Metadata Grid (4 formal columns)
    const metaY = 144;
    const metaH = 38;
    const colWidths = [96, 138, 152, CONTENT_W - 96 - 138 - 152];
    const metaItems = [
      { label: 'DOCUMENT REF', value: 'SB-MAN-OPS' },
      { label: 'PLANNING & BILLING', value: 'Build Free, Publish Live' },
      { label: 'CONVENOR SIGN-IN', value: 'Ctrl+Shift+A / Cmd+Shift+A' },
      { label: 'CONVENOR SUPPORT', value: 'brent.nevills@gmail.com' },
    ];

    doc.setFillColor(FILL_HEADER[0], FILL_HEADER[1], FILL_HEADER[2]);
    doc.rect(MARGIN_X, metaY, CONTENT_W, 16, 'F');
    doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
    doc.setLineWidth(0.6);
    doc.rect(MARGIN_X, metaY, CONTENT_W, metaH, 'S');
    doc.line(MARGIN_X, metaY + 16, PAGE_W - MARGIN_X, metaY + 16);

    let cx = MARGIN_X;
    metaItems.forEach((item, idx) => {
      if (idx > 0) {
        doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
        doc.line(cx, metaY, cx, metaY + metaH);
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(INK_MUTED[0], INK_MUTED[1], INK_MUTED[2]);
      doc.text(item.label, cx + 8, metaY + 10.5);

      doc.setFont('helvetica', idx === 3 ? 'bold' : 'normal');
      doc.setFontSize(8.5);
      const valColor = idx === 3 ? INK_STEEL : INK_NAVY;
      doc.setTextColor(valColor[0], valColor[1], valColor[2]);
      doc.text(item.value, cx + 8, metaY + 30);
      cx += colWidths[idx];
    });

    // Workflow Overview Strip (3 formal columns)
    const ovY = 198;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.text('OPERATIONAL LIFECYCLE OVERVIEW', MARGIN_X, ovY);

    const stages = [
      {
        tag: 'PHASE 1  |  DESIGN & PREVIEW',
        title: 'Configure Everything Free',
        desc: 'Select format, team count, logos, hex colors, custom tiebreakers, gyms, and match times in Convenor Studio before paying.',
      },
      {
        tag: 'PHASE 2  |  PUBLISH LIVE',
        title: 'Unlock Event & Co-Admins',
        desc: 'Pay per event, enter an organization code, or purchase an annual license (includes hand-tested tiebreaker and format verification).',
      },
      {
        tag: 'PHASE 3  |  GAME DAY',
        title: 'Score & Share Spectators',
        desc: 'Submit set-by-set scores from any device, advance playoff brackets automatically, print PDF packets, and share one mobile link.',
      },
    ];

    const stageBoxY = ovY + 8;
    const stageW = CONTENT_W / 3;
    const stageH = 74;

    doc.setFillColor(FILL_ZEBRA[0], FILL_ZEBRA[1], FILL_ZEBRA[2]);
    doc.rect(MARGIN_X, stageBoxY, CONTENT_W, stageH, 'F');
    doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
    doc.setLineWidth(0.6);
    doc.rect(MARGIN_X, stageBoxY, CONTENT_W, stageH, 'S');

    stages.forEach((st, idx) => {
      const sx = MARGIN_X + idx * stageW;
      if (idx > 0) {
        doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
        doc.line(sx, stageBoxY, sx, stageBoxY + stageH);
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(INK_STEEL[0], INK_STEEL[1], INK_STEEL[2]);
      doc.text(st.tag, sx + 10, stageBoxY + 14);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
      doc.text(st.title, sx + 10, stageBoxY + 27);

      drawPlainLines(doc, st.desc, sx + 10, stageBoxY + 39, stageW - 20, 7.9, 10.2, 'normal', INK_BODY);
    });

    // Formal Table of Contents Index
    const tocY = stageBoxY + stageH + 22;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.text('TABLE OF CONTENTS', MARGIN_X, tocY);

    const tableTop = tocY + 8;
    const headerH = 20;
    doc.setFillColor(FILL_HEADER[0], FILL_HEADER[1], FILL_HEADER[2]);
    doc.rect(MARGIN_X, tableTop, CONTENT_W, headerH, 'F');
    doc.setDrawColor(RULE_DARK[0], RULE_DARK[1], RULE_DARK[2]);
    doc.setLineWidth(0.8);
    doc.line(MARGIN_X, tableTop, PAGE_W - MARGIN_X, tableTop);
    doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
    doc.setLineWidth(0.6);
    doc.line(MARGIN_X, tableTop + headerH, PAGE_W - MARGIN_X, tableTop + headerH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.text('SEC', MARGIN_X + 8, tableTop + 13);
    doc.text('SECTION TITLE & COVERAGE', MARGIN_X + 40, tableTop + 13);
    doc.text('START PATH', MARGIN_X + 270, tableTop + 13);
    doc.text('PAGE', PAGE_W - MARGIN_X - 8, tableTop + 13, { align: 'right' });

    let rowY = tableTop + headerH;
    sections.forEach((sec, idx) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      const subLines: string[] = doc.splitTextToSize(sec.subtitle, 214);
      const navLines: string[] = doc.splitTextToSize(sec.whereToStart, 185);
      const rowH = Math.max(
        30,
        18 + subLines.length * 9.5 + 4,
        14 + navLines.length * 10 + 6
      );

      if (idx % 2 === 1) {
        doc.setFillColor(FILL_ZEBRA[0], FILL_ZEBRA[1], FILL_ZEBRA[2]);
        doc.rect(MARGIN_X, rowY, CONTENT_W, rowH, 'F');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(INK_STEEL[0], INK_STEEL[1], INK_STEEL[2]);
      doc.text(sec.number, MARGIN_X + 8, rowY + 14);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
      doc.text(sec.title, MARGIN_X + 40, rowY + 14);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(INK_MUTED[0], INK_MUTED[1], INK_MUTED[2]);
      subLines.forEach((ln, lIdx) => {
        doc.text(ln, MARGIN_X + 40, rowY + 25 + lIdx * 9.5);
      });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(INK_BODY[0], INK_BODY[1], INK_BODY[2]);
      navLines.forEach((ln, lIdx) => {
        doc.text(ln, MARGIN_X + 270, rowY + 14 + lIdx * 10);
      });

      const pgNum = tocPageMap?.[sec.id] ?? idx + 2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
      doc.text(String(pgNum), PAGE_W - MARGIN_X - 8, rowY + 15, { align: 'right' });

      rowY += rowH;
      doc.setDrawColor(RULE_HAIR[0], RULE_HAIR[1], RULE_HAIR[2]);
      doc.setLineWidth(0.5);
      doc.line(MARGIN_X, rowY, PAGE_W - MARGIN_X, rowY);
    });

    // Bottom crisp rule under TOC
    doc.setDrawColor(RULE_DARK[0], RULE_DARK[1], RULE_DARK[2]);
    doc.setLineWidth(0.8);
    doc.line(MARGIN_X, rowY, PAGE_W - MARGIN_X, rowY);
  };

  drawCoverPage();

  // =========================================================
  // SECTIONS 01-08: CLEAN EDITORIAL OPERATIONS LAYOUT
  // =========================================================
  sections.forEach((sec, secIdx) => {
    const headerLabel = `SECTION ${sec.number}  |  ${sec.title.toUpperCase()}`;

    if (secIdx === 0) {
      startNewPage(headerLabel);
    } else {
      const remaining = BOTTOM_Y - y;
      if (remaining < 210) {
        startNewPage(headerLabel);
      } else {
        y += 16;
      }
    }

    sectionStartPages[sec.id] = doc.getNumberOfPages();

    // Section Top Architectural Rule
    doc.setFillColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.rect(MARGIN_X, y, CONTENT_W, 1.8, 'F');
    y += 14;

    // Section Kicker + Navigation Cue
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(INK_STEEL[0], INK_STEEL[1], INK_STEEL[2]);
    doc.text(`SECTION ${sec.number}`, MARGIN_X, y);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(INK_MUTED[0], INK_MUTED[1], INK_MUTED[2]);
    doc.text(`PATH: ${sec.whereToStart}`, PAGE_W - MARGIN_X, y, {
      align: 'right',
      maxWidth: CONTENT_W - 80,
    });
    y += 17;

    // Section Heading
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14.5);
    doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.text(`${sec.number}. ${sec.title}`, MARGIN_X, y);
    y += 15;

    // Subtitle
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(INK_BODY[0], INK_BODY[1], INK_BODY[2]);
    const subH = drawPlainLines(doc, sec.subtitle, MARGIN_X, y, CONTENT_W, 9.2, 12, 'bold', INK_BODY);
    y += subH + 2;

    // Summary
    const sumH = drawPlainLines(doc, sec.summary, MARGIN_X, y, CONTENT_W, 9, 12.6, 'normal', INK_BODY);
    y += sumH + 6;

    doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
    doc.setLineWidth(0.6);
    doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
    y += 14;

    // Optional Checklist Table (Section 01)
    if (sec.checklist && sec.checklist.length > 0) {
      const phaseColW = 104;
      const taskColW = CONTENT_W - phaseColW - 20;
      const rows = sec.checklist.map((item) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        const taskLines: string[] = doc.splitTextToSize(item.task, taskColW);
        return {
          phase: item.phase,
          taskLines,
          h: Math.max(20, taskLines.length * 11.8 + 10),
        };
      });

      const tableH = 20 + rows.reduce((s, r) => s + r.h, 0);
      ensureSpace(tableH + 10, headerLabel);

      // Header Bar
      doc.setFillColor(FILL_HEADER[0], FILL_HEADER[1], FILL_HEADER[2]);
      doc.rect(MARGIN_X, y, CONTENT_W, 20, 'F');
      doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
      doc.setLineWidth(0.6);
      doc.rect(MARGIN_X, y, CONTENT_W, tableH, 'S');
      doc.line(MARGIN_X + phaseColW, y, MARGIN_X + phaseColW, y + tableH);
      doc.line(MARGIN_X, y + 20, PAGE_W - MARGIN_X, y + 20);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
      doc.text('STAGE', MARGIN_X + 8, y + 13);
      doc.text('TOURNAMENT LAUNCH CHECKLIST', MARGIN_X + phaseColW + 10, y + 13);

      let ry = y + 20;
      rows.forEach((row, rIdx) => {
        if (rIdx > 0) {
          doc.setDrawColor(RULE_HAIR[0], RULE_HAIR[1], RULE_HAIR[2]);
          doc.line(MARGIN_X, ry, PAGE_W - MARGIN_X, ry);
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.4);
        doc.setTextColor(INK_STEEL[0], INK_STEEL[1], INK_STEEL[2]);
        doc.text(row.phase, MARGIN_X + 8, ry + 13);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(INK_BODY[0], INK_BODY[1], INK_BODY[2]);
        row.taskLines.forEach((ln, lIdx) => {
          doc.text(ln, MARGIN_X + phaseColW + 10, ry + 13 + lIdx * 11.8);
        });
        ry += row.h;
      });

      y += tableH + 14;
    }

    // Numbered Operating Procedures (Clean typographic alignment, no bubble cards)
    const numColW = 22;
    const textColX = MARGIN_X + numColW;
    const textColW = CONTENT_W - numColW;
    const subColX = textColX + 15;
    const subColW = CONTENT_W - numColW - 15;

    sec.steps.forEach((step, stepIdx) => {
      const wrappedActions = step.actions.map((act) => ({
        lines: wrapRichText(doc, act, subColW, 9),
      }));

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.2);
      const headingLines: string[] = doc.splitTextToSize(step.heading, textColW);
      const whereLines: string[] = step.where
        ? doc.splitTextToSize(`Location: ${step.where}`, textColW)
        : [];

      const actionHeights = wrappedActions.map((wa) => wa.lines.length * 12.6 + 4);
      const headingBlockH =
        headingLines.length * 13 +
        (whereLines.length > 0 ? whereLines.length * 10.5 + 4 : 3);
      const fullStepH = headingBlockH + actionHeights.reduce((s, h) => s + h, 0) + 8;

      // Never orphan heading without at least action a.
      const minHeaderAndFirstAction = headingBlockH + (actionHeights[0] || 0) + 12;

      if (fullStepH <= BOTTOM_Y - TOP_Y && y + fullStepH > BOTTOM_Y) {
        startNewPage(headerLabel);
      } else if (y + minHeaderAndFirstAction > BOTTOM_Y) {
        startNewPage(headerLabel);
      }

      if (stepIdx > 0 && y > TOP_Y + 4) {
        doc.setDrawColor(RULE_HAIR[0], RULE_HAIR[1], RULE_HAIR[2]);
        doc.setLineWidth(0.5);
        doc.line(MARGIN_X, y - 4, PAGE_W - MARGIN_X, y - 4);
        y += 6;
      }

      // Left Step Number
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
      doc.text(`${stepIdx + 1}.`, MARGIN_X, y + 10);

      // Step Title
      let sy = y + 10;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.2);
      doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
      headingLines.forEach((ln) => {
        doc.text(ln, textColX, sy);
        sy += 13;
      });

      if (whereLines.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(INK_STEEL[0], INK_STEEL[1], INK_STEEL[2]);
        whereLines.forEach((ln) => {
          doc.text(ln, textColX, sy);
          sy += 10.5;
        });
        sy += 4;
      } else {
        sy += 2;
      }

      y = sy;

      wrappedActions.forEach((wa, actIdx) => {
        const actH = actionHeights[actIdx];
        if (y + actH > BOTTOM_Y) {
          startNewPage(headerLabel);
          // Continuation cue
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.8);
          doc.setTextColor(INK_MUTED[0], INK_MUTED[1], INK_MUTED[2]);
          doc.text(`Step ${stepIdx + 1} (continued)`, textColX, y + 6);
          y += 18;
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(INK_MUTED[0], INK_MUTED[1], INK_MUTED[2]);
        doc.text(`${String.fromCharCode(97 + actIdx)}.`, textColX, y);

        drawRichLines(doc, wa.lines, subColX, y, 12.6, 9, INK_BODY, INK_NAVY);
        y += actH;
      });

      y += 6;
    });

    // Architectural 2-Column Operations Matrix: Automated Behavior | Recommended Practices
    const halfW = CONTENT_W / 2;
    const itemTextW = halfW - 28;
    const measureColItems = (items: string[]) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      return items.map((t) => {
        const lines: string[] = doc.splitTextToSize(t, itemTextW);
        return { lines, h: lines.length * 11.4 + 4 };
      });
    };

    const autoItems = measureColItems(sec.whatHappensAuto);
    const tipItems = measureColItems(sec.tips);
    const leftH = autoItems.reduce((s, i) => s + i.h, 0);
    const rightH = tipItems.reduce((s, i) => s + i.h, 0);
    const panelH = 20 + Math.max(leftH, rightH) + 12;

    ensureSpace(panelH + 10, headerLabel);

    doc.setFillColor(WHITE[0], WHITE[1], WHITE[2]);
    doc.rect(MARGIN_X, y, CONTENT_W, panelH, 'F');
    doc.setFillColor(FILL_HEADER[0], FILL_HEADER[1], FILL_HEADER[2]);
    doc.rect(MARGIN_X, y, CONTENT_W, 18, 'F');

    doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
    doc.setLineWidth(0.6);
    doc.rect(MARGIN_X, y, CONTENT_W, panelH, 'S');
    doc.line(MARGIN_X, y + 18, PAGE_W - MARGIN_X, y + 18);
    doc.line(MARGIN_X + halfW, y, MARGIN_X + halfW, y + panelH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.text('AUTOMATED SYSTEM BEHAVIOR', MARGIN_X + 10, y + 11.5);
    doc.text('OPERATIONAL BEST PRACTICES', MARGIN_X + halfW + 10, y + 11.5);

    let ly = y + 30;
    autoItems.forEach((item) => {
      doc.setFillColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
      doc.rect(MARGIN_X + 10, ly - 5, 3, 3, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      doc.setTextColor(INK_BODY[0], INK_BODY[1], INK_BODY[2]);
      item.lines.forEach((ln, lIdx) => {
        doc.text(ln, MARGIN_X + 19, ly + lIdx * 11.4);
      });
      ly += item.h;
    });

    let ryCol = y + 30;
    tipItems.forEach((item) => {
      doc.setFillColor(INK_STEEL[0], INK_STEEL[1], INK_STEEL[2]);
      doc.rect(MARGIN_X + halfW + 10, ryCol - 5, 3, 3, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      doc.setTextColor(INK_BODY[0], INK_BODY[1], INK_BODY[2]);
      item.lines.forEach((ln, lIdx) => {
        doc.text(ln, MARGIN_X + halfW + 19, ryCol + lIdx * 11.4);
      });
      ryCol += item.h;
    });

    y += panelH + 14;

    // Optional Troubleshooting Reference Table (Section 08)
    if (sec.faqs && sec.faqs.length > 0) {
      const qColW = 188;
      const aColW = CONTENT_W - qColW - 22;

      const drawFaqHeader = () => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
        doc.text('TROUBLESHOOTING & REFERENCE MATRIX', MARGIN_X, y + 2);
        y += 10;

        doc.setFillColor(FILL_HEADER[0], FILL_HEADER[1], FILL_HEADER[2]);
        doc.rect(MARGIN_X, y, CONTENT_W, 19, 'F');
        doc.setDrawColor(RULE_DARK[0], RULE_DARK[1], RULE_DARK[2]);
        doc.setLineWidth(0.7);
        doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
        doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
        doc.setLineWidth(0.6);
        doc.line(MARGIN_X, y + 19, PAGE_W - MARGIN_X, y + 19);
        doc.line(MARGIN_X, y, MARGIN_X, y + 19);
        doc.line(PAGE_W - MARGIN_X, y, PAGE_W - MARGIN_X, y + 19);
        doc.line(MARGIN_X + qColW, y, MARGIN_X + qColW, y + 19);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
        doc.text('SCENARIO / QUESTION', MARGIN_X + 8, y + 12.5);
        doc.text('RESOLUTION', MARGIN_X + qColW + 10, y + 12.5);
        y += 19;
      };

      ensureSpace(95, headerLabel);
      drawFaqHeader();

      sec.faqs.forEach((faq, fIdx) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.6);
        const qLines: string[] = doc.splitTextToSize(faq.question, qColW - 16);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        const aLines: string[] = doc.splitTextToSize(faq.answer, aColW);
        const rowH = Math.max(qLines.length * 11.5, aLines.length * 11.5) + 14;

        if (y + rowH > BOTTOM_Y) {
          startNewPage(headerLabel);
          drawFaqHeader();
        }

        if (fIdx % 2 === 1) {
          doc.setFillColor(FILL_ZEBRA[0], FILL_ZEBRA[1], FILL_ZEBRA[2]);
          doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
        }

        doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
        doc.setLineWidth(0.5);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'S');
        doc.line(MARGIN_X + qColW, y, MARGIN_X + qColW, y + rowH);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.6);
        doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
        qLines.forEach((ln, lIdx) => {
          doc.text(ln, MARGIN_X + 8, y + 13 + lIdx * 11.5);
        });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(INK_BODY[0], INK_BODY[1], INK_BODY[2]);
        aLines.forEach((ln, lIdx) => {
          doc.text(ln, MARGIN_X + qColW + 10, y + 13 + lIdx * 11.5);
        });

        y += rowH;
      });
    }
  });

  // Running Footer across all pages
  const totalPages = doc.getNumberOfPages();
  const dateLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(RULE_LIGHT[0], RULE_LIGHT[1], RULE_LIGHT[2]);
    doc.setLineWidth(0.6);
    doc.line(MARGIN_X, PAGE_H - 36, PAGE_W - MARGIN_X, PAGE_H - 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(INK_MUTED[0], INK_MUTED[1], INK_MUTED[2]);
    doc.text(
      `ScoreBox Athletic Operations  |  Convenor Instruction Manual  |  ${dateLabel}`,
      MARGIN_X,
      PAGE_H - 22
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(INK_NAVY[0], INK_NAVY[1], INK_NAVY[2]);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 22, { align: 'right' });
  }

  return { doc, sectionStartPages };
}

export interface GeneratedManualPdf {
  doc: jsPDF;
  filename: string;
  blob: Blob;
  blobUrl: string;
}

export function buildConvenorManualPdf(
  sections: ManualSection[] = MANUAL_SECTIONS
): GeneratedManualPdf {
  // Pass 1 computes exact starting page number for each section so the Cover Table of Contents is 100% accurate
  const pass1 = renderManualDocument(sections);
  // Pass 2 renders final PDF with populated page numbers in the Table of Contents
  const { doc } = renderManualDocument(sections, pass1.sectionStartPages);

  const filename = 'ScoreBox_Convenor_Manual.pdf';
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);

  return { doc, filename, blob, blobUrl };
}
