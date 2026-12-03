import {jsPDF} from 'jspdf';
import {MatrimonialProfile} from '../types/marriage';

export interface ProfilePdfPrivateDetails {
  guardianPhone?: string;
  whatsappNumber?: string;
  guardianEmail?: string;
  photoDataUrl?: string;
  createdAtMs?: number;
  status?: string;
  adminNotes?: string;
}

const PUBLIC_PROFILE_BASE = 'https://sufi-marriage-bureau.vercel.app/profile';

function toPdfSafeText(value: unknown, fallback = 'N/A'): string {
  const raw = String(value ?? '').trim();
  if (!raw) return fallback;
  // Strip characters outside printable Latin-1 so built-in Helvetica font never renders garbled bytes
  const cleaned = raw
    .replace(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

export function downloadProfilePdf(
  profile: MatrimonialProfile,
  details?: ProfilePdfPrivateDetails
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const drawFooter = () => {
    doc.setDrawColor(216, 180, 90);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 16, pageWidth - margin, pageHeight - 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(90, 105, 98);
    doc.text(
      `Sufi Marriage Bureau Punjab  |  ${PUBLIC_PROFILE_BASE}/${toPdfSafeText(profile.id, 'profile')}`,
      margin,
      pageHeight - 10
    );
    doc.text(
      'Call & WA: 0341-6313726 · 0308-8402832 | Business WA: 0342-7314611',
      pageWidth - margin,
      pageHeight - 10,
      {align: 'right'}
    );
  };

  // Header Banner
  doc.setFillColor(7, 29, 21);
  doc.rect(0, 0, pageWidth, 38, 'F');
  doc.setFillColor(232, 200, 110);
  doc.rect(0, 38, pageWidth, 1.8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(232, 200, 110);
  doc.text('SUFI MARRIAGE BUREAU PUNJAB', margin, 12);

  doc.setFontSize(19);
  doc.setTextColor(255, 255, 255);
  doc.text('Confidential Matrimonial Profile', margin, 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(232, 232, 224);
  const categoryLabel =
    profile.gender === 'bride' ? 'Bride Profile' : 'Groom Profile';
  const submittedLabel = details?.createdAtMs
    ? `Submitted: ${new Date(details.createdAtMs).toLocaleDateString()}`
    : profile.verifiedDate;
  doc.text(
    `Registration ID: ${toPdfSafeText(profile.id)}   |   ${categoryLabel}   |   ${toPdfSafeText(submittedLabel)}`,
    margin,
    30
  );

  let y = 48;

  // Candidate Summary Card (with optional private photo)
  const validPhoto =
    details?.photoDataUrl &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
      details.photoDataUrl
    )
      ? details.photoDataUrl
      : undefined;

  const photoBoxSize = 30;
  const textMaxWidth = validPhoto ? contentWidth - photoBoxSize - 8 : contentWidth;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(10, 46, 34);
  const nameLines = doc.splitTextToSize(
    toPdfSafeText(profile.displayName, 'Candidate'),
    textMaxWidth
  );
  doc.text(nameLines, margin, y);

  let headerTextY = y + nameLines.length * 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(60, 75, 68);
  doc.text(
    `${profile.age} Years  |  Height: ${toPdfSafeText(profile.height)}  |  Status: ${toPdfSafeText(profile.maritalStatus)}`,
    margin,
    headerTextY
  );
  headerTextY += 6;
  doc.text(
    `Location: ${toPdfSafeText(profile.village)}, ${toPdfSafeText(profile.tehsil)}, ${toPdfSafeText(profile.district)}`,
    margin,
    headerTextY
  );
  headerTextY += 6;
  doc.setFontSize(9);
  doc.setTextColor(122, 23, 36);
  doc.text(
    `Profile Link: ${PUBLIC_PROFILE_BASE}/${toPdfSafeText(profile.id)}`,
    margin,
    headerTextY
  );

  if (validPhoto) {
    try {
      const imgFormat = validPhoto.startsWith('data:image/png')
        ? 'PNG'
        : validPhoto.startsWith('data:image/webp')
          ? 'WEBP'
          : 'JPEG';
      doc.setDrawColor(216, 180, 90);
      doc.setLineWidth(0.5);
      doc.rect(pageWidth - margin - photoBoxSize, y - 5, photoBoxSize, photoBoxSize);
      doc.addImage(
        validPhoto,
        imgFormat,
        pageWidth - margin - photoBoxSize + 0.5,
        y - 4.5,
        photoBoxSize - 1,
        photoBoxSize - 1
      );
    } catch {
      // Skip unsupported image formats gracefully without blocking PDF download
    }
  }

  y = Math.max(headerTextY + 8, validPhoto ? y + photoBoxSize + 2 : headerTextY + 8);

  // Divider
  doc.setDrawColor(220, 215, 200);
  doc.setLineWidth(0.35);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 24) {
      drawFooter();
      doc.addPage();
      y = 18;
    }
  };

  // Structured Particulars Grid
  const rows: Array<[string, string]> = [
    ['Caste & Sect', `${toPdfSafeText(profile.caste)} (${toPdfSafeText(profile.sect)})`],
    [
      'Education',
      `${toPdfSafeText(profile.education)}${profile.educationDetails ? ` (${toPdfSafeText(profile.educationDetails)})` : ''}`,
    ],
    ['Occupation', toPdfSafeText(profile.occupation)],
    ['Monthly Income', toPdfSafeText(profile.monthlyIncome)],
    ['District', toPdfSafeText(profile.district)],
    ['Tehsil / City', toPdfSafeText(profile.tehsil)],
    ['Village / Chak', toPdfSafeText(profile.village)],
    ...(details?.status
      ? [['Record Status', toPdfSafeText(details.status.toUpperCase())] as [string, string]]
      : []),
  ];

  const labelColWidth = 44;
  const valColWidth = contentWidth - labelColWidth;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(10, 46, 34);
  doc.text('Candidate Particulars', margin, y);
  y += 6;

  for (const [label, value] of rows) {
    const valLines = doc.splitTextToSize(value, valColWidth - 4);
    const rowHeight = Math.max(7, valLines.length * 5.2 + 2.5);
    ensureSpace(rowHeight + 2);

    doc.setFillColor(250, 249, 245);
    doc.rect(margin, y - 4.2, contentWidth, rowHeight, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(80, 95, 88);
    doc.text(label, margin + 2, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(16, 36, 28);
    doc.text(valLines, margin + labelColWidth, y);

    y += rowHeight + 1.5;
  }

  const drawTextBlock = (title: string, bodyText: string) => {
    const cleanBody = toPdfSafeText(bodyText, 'Shared during family consultation.');
    const lines = doc.splitTextToSize(cleanBody, contentWidth - 8);
    const boxHeight = 10 + lines.length * 5.2;
    ensureSpace(boxHeight + 6);

    y += 3;
    doc.setFillColor(250, 249, 245);
    doc.setDrawColor(216, 180, 90);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(10, 46, 34);
    doc.text(title, margin + 4, y + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 45, 38);
    doc.text(lines, margin + 4, y + 11.5);

    y += boxHeight + 4;
  };

  drawTextBlock('Family Details', profile.familyDetails);
  drawTextBlock('Partner Preferences & Expectations', profile.partnerPreference);

  if (details?.adminNotes?.trim()) {
    drawTextBlock('Internal Matchmaker Notes', details.adminNotes);
  }

  // Confidential Contact Box OR Public Bureau Inquiry Box
  const hasPrivateContact = Boolean(
    details?.guardianPhone || details?.whatsappNumber
  );
  const contactLinesCount = hasPrivateContact
    ? details?.guardianEmail
      ? 3
      : 2
    : 2;
  const contactBoxHeight = 14 + contactLinesCount * 5.8;
  ensureSpace(contactBoxHeight + 6);

  y += 3;
  doc.setFillColor(10, 46, 34);
  doc.roundedRect(margin, y, contentWidth, contactBoxHeight, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(232, 200, 110);
  doc.text(
    hasPrivateContact
      ? 'CONFIDENTIAL APPLICANT CONTACT DETAILS'
      : 'BUREAU CONSULTATION DESK (CONFIDENTIAL INTRODUCTION)',
    margin + 4,
    y + 7
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  if (hasPrivateContact) {
    let contactY = y + 13.5;
    doc.text(
      `Contact Phone: ${toPdfSafeText(details?.guardianPhone)}`,
      margin + 4,
      contactY
    );
    contactY += 5.8;
    doc.text(
      `WhatsApp Number: ${toPdfSafeText(details?.whatsappNumber || details?.guardianPhone)}`,
      margin + 4,
      contactY
    );
    if (details?.guardianEmail) {
      contactY += 5.8;
      doc.text(
        `Email: ${toPdfSafeText(details.guardianEmail)}`,
        margin + 4,
        contactY
      );
    }
  } else {
    doc.text(
      'Direct Call & WhatsApp: 0341-6313726  |  0308-8402832',
      margin + 4,
      y + 13.5
    );
    doc.text(
      'Business WhatsApp: 0342-7314611  (Guardian contact shared after mutual consent)',
      margin + 4,
      y + 19.3
    );
  }

  drawFooter();

  const safeFileId =
    profile.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'sufi-marriage-profile';
  doc.save(`${safeFileId}-profile.pdf`);
}

export function triggerProfilePrint(): void {
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print();
  }
}
