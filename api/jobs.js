export default async function handler(req, res) {
  // Allow cross-origin requests from your frontend
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');

  // Try loading .env.local in development if env vars aren't present
  try {
    // dynamic import so this still runs in environments without dotenv
    const dotenv = await import('dotenv');
    dotenv.config({ path: '.env.local' });
  } catch (e) {
    // ignore - we'll handle missing vars below
  }

  const token = process.env.AIRTABLE_TOKEN;
  const baseId = process.env.AIRTABLE_BASE_ID;
  const tableId = process.env.AIRTABLE_TABLE_ID;

  if (!token || !baseId || !tableId) {
    return res.status(500).json({ error: 'Missing environment variables' });
  }

  try {
    // Only fetch active listings, sorted by date added (newest first)
    const filter = encodeURIComponent('{Status}="Active"');
    const url = `https://api.airtable.com/v0/${baseId}/${tableId}?filterByFormula=${filter}&sort[0][field]=Date+Added&sort[0][direction]=desc`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Airtable error: ${response.status}`);
    }

    const data = await response.json();

    // Clean and shape the data before sending to frontend
    const jobs = data.records.map((record) => ({
      id: record.id,
      title: record.fields['Job Title'] || '',
      company: record.fields['Company'] || '',
      location: record.fields['Location'] || '',
      roleType: record.fields['Role'] || '',
      url: record.fields['Careers Page URL'] || '',
      dateAdded: record.fields['Date Added'] || '',
      logo: record.fields['Logo'] && record.fields['Logo'][0] ? record.fields['Logo'][0].url : '',
    }));

    return res.status(200).json({ jobs });
  } catch (error) {
    console.error('Error fetching from Airtable:', error);
    return res.status(500).json({ error: 'Failed to fetch jobs' });
  }
}