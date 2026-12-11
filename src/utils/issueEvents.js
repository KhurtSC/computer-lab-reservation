import { EventEmitter } from 'node:events';

export const issueEvents = new EventEmitter();

issueEvents.on('created', (issue) => {
  console.log(`New ${issue.category} issue on computer ${issue.computerId}`);
});