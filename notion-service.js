/**
 * Fetch Notion Data
 * small programm to execute in an Node environment!
 */

const fs = require('fs');
const path = require('path');
const { Client } = require('@notionhq/client');

/* ------------------- Setup ------------------- */

// Environment-Variables
const notionToken = process.env.NOTION_TOKEN;
const productsId = process.env.NOTION_PRODUCTS_ID;
const productFeaturesId = process.env.NOTION_PRODUCT_FEATURES_ID;

if (!notionToken) {
    console.error('ERROR: NOTION_TOKEN not provided.');
    process.exit(1);
}

const notion = new Client({
    auth: notionToken,
    fetch
});

/* ------------------- Global Helperfunction ------------------- */

/**
 * Extract plain text from a Notion-property-field (title or rich_text)
 */
function getText(prop) {
    if (!prop) return null;
    const textArray = prop.rich_text || prop.title || [];
    return textArray.map(t => t.plain_text).join(' ').trim() || null;
}

/**
 * Write JSON-Data in a file and create a directory if necessary
 */
function writeJsonFile(filePath, data) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    console.log(`${data.length} Datensätze exportiert → ${filePath}`);
}

/* ------------------- Notion Queries ------------------- */

async function fetchContent() {
    if (!productsId) return console.warn('NOTION_PRODUCTS_ID not set — skipping products.');
    console.log('Fetching products...');

    try {
        const response = await notion.dataSources.query({
            data_source_id: productsId,
        });

        // This you have to adjust to your db scheme
        const data = response.results
            .sort((a, b) => a.properties.Sort.number - b.properties.Sort.number ) // Added a "Sort"-Column because Notion UI Sort is in API not available
            .map(page => {
            const props = page.properties;
            return {
                id: page.id,
                key: getText(props['Key']),
            };
        });

        writeJsonFile('./apps/_content_data/notion_products.json', data);
    } catch (err) {
        console.error('Notion query failed (products):', err.body ?? err);
    }
}

/* ------------------- Main ------------------- */

(async () => {
    await fetchContent();
})();
