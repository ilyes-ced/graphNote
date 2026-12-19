## graphNote
A personal productivity app built with SolidJS and Electron, inspired by [Milanote](https://milanote.com).

![Alt text](images/img.png)


### features
- Infinite, free-form canvas with drag-and-drop
- Zoom and pan
- Nested boards (boards inside boards)
- Columns to organize cards
- Snap-to-grid and alignment guides
- Multi-select, group move, copy/paste, duplicate
- Board and card color customization
- Drawing and sketching tools (freehand, shapes)
- Search functionality
- Node background and text colors
- Board minimap
- Drag-and-drop file import
- backups


#### Types of Nodes
- Note with rich text editor
- Todo list
- Table
- Url 
  - Url content preview + caching
  - Youtube video playback + download
- Images, Videos, Audio
- Documents
- Line and arrow connectors
- Tier list
- Activity/habit tracker
- Organizer nodes:
  - Columns (Container for other nodes)
  - Boards
- MermaidJs graphs






### Tech stack

- [SolidJS](https://www.solidjs.com/)
- [Electron](https://www.electronjs.org/)
- Tailwind CSS
- Cheerio (URL metadata scraping)




### Getting started

```bash
git clone https://github.com/ilyes-ced/graphnote
cd graphnote
npm install
npm run dev
```

### Roadmap

- [ ] Board templates
- [ ] Global search
- [ ] Freehand drawing
- [ ] Export to PDF / image
- [ ] Encryption