import express, { Request, Response } from 'express';
import cors from 'cors';
import * as mdiIcons from '@mdi/js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());

const metaPath = path.resolve(__dirname, '../node_modules/@mdi/svg/meta.json');
const metaItems = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));

app.get('/api/tags', (req: Request, res: Response) => {
    const tags = new Set<string>();
    metaItems.forEach((item: any) => {
        item.tags.forEach((tag: string) => tags.add(tag));
    });
    res.json(Array.from(tags).sort());
});

app.get('/api/icons', (req: Request, res: Response) => {
    const { tag, search, page = '1', limit = '100' } = req.query;
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);

    let filtered = metaItems;
    if (tag) {
        filtered = filtered.filter((i: any) => i.tags.includes(tag as string));
    }
    if (search) {
        const s = (search as string).toLowerCase();
        filtered = filtered.filter((i: any) =>
            i.name.toLowerCase().includes(s) ||
            i.aliases.some((a: string) => a.toLowerCase().includes(s))
        );
    }

    const total = filtered.length;
    const paginated = filtered.slice((p - 1) * l, p * l);

    const results = paginated.map((i: any) => {
        const jsName = 'mdi' + i.name.split('-').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
        return {
            id: jsName,
            name: i.name,
            tags: i.tags,
            path: (mdiIcons as any)[jsName] || ''
        };
    });

    res.json({
        total,
        page: p,
        limit: l,
        items: results
    });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Icon API running on port ${PORT}`);
});
