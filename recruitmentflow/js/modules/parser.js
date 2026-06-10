const Parser = (() => {
  const SKILLS = [
    'JavaScript','TypeScript','React','Angular','Vue','Node.js','Python','Java','C#','PHP','SQL','PostgreSQL',
    'MySQL','MongoDB','AWS','Azure','Docker','Kubernetes','Figma','Excel','Power BI','Salesforce',
    'Recruitment','Sourcing','Screening','Interviewing','Onboarding','Payroll','HRIS','Communication'
  ];

  const clean = (text) => String(text || '').replace(/\s+/g, ' ').trim();
  const lines = (text) => String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  const parsePdf = async (file) => {
    if (!window.pdfjsLib) throw new Error('PDF.js is not loaded');
    const buffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buffer }).promise;
    const chunks = [];
    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo += 1) {
      const page = await pdf.getPage(pageNo);
      const content = await page.getTextContent();
      chunks.push(content.items.map((item) => item.str).join(' '));
    }
    return chunks.join('\n');
  };

  const parseDocx = async (file) => {
    if (!window.mammoth) throw new Error('Mammoth.js is not loaded');
    const arrayBuffer = await file.arrayBuffer();
    const result = await window.mammoth.extractRawText({ arrayBuffer });
    return result.value || '';
  };

  const extract = (text) => {
    const source = String(text || '');
    const flat = clean(source);
    const parts = lines(source);
    const email = flat.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || '';
    const phone = flat.match(/(?:\+?\d[\s().-]*){9,16}/)?.[0]?.trim() || '';
    const years = flat.match(/(\d{1,2})\+?\s*(?:years|yrs)\s+(?:of\s+)?experience/i)?.[1] || '';
    const skills = SKILLS.filter((skill) => new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(flat));
    const firstNameLine = parts.find((line) =>
      line.length <= 60 &&
      !line.includes('@') &&
      !/\d/.test(line) &&
      !/resume|curriculum|vitae|profile|summary|experience|education/i.test(line)
    );
    const roleLine = parts.find((line) => /developer|engineer|manager|consultant|analyst|recruiter|designer|specialist|coordinator|administrator|director/i.test(line));
    const educationLine = parts.find((line) => /degree|diploma|bachelor|master|university|college|certification|matric/i.test(line));
    const locationLine = parts.find((line) => /johannesburg|cape town|durban|pretoria|remote|south africa|gauteng|western cape|kwazulu/i.test(line));
    const score = Math.min(100, 30 + (email ? 15 : 0) + (phone ? 10 : 0) + (years ? 15 : 0) + Math.min(25, skills.length * 4) + (educationLine ? 5 : 0));

    return {
      name: firstNameLine || '',
      email,
      phone,
      role: roleLine || '',
      experience: years,
      skills: skills.join(', '),
      education: educationLine || '',
      location: locationLine || '',
      status: 'Applied',
      source: 'Other',
      notes: '',
      rawText: source,
      score,
      confidence: score >= 75 ? 'High' : score >= 50 ? 'Medium' : 'Low'
    };
  };

  const parse = async (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    let text = '';
    if (ext === 'pdf') text = await parsePdf(file);
    else if (ext === 'docx') text = await parseDocx(file);
    else throw new Error('Unsupported file format');
    return extract(text);
  };

  return { parse, extract };
})();
