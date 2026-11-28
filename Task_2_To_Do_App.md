# Task 2 — To-do list web app

Build a fast, single-page task list for Muhammad Saqib’s Arch Technologies web development internship. Work inside the Task 2 folder. The prompts below are for Saqib to send one at a time.

## Stack and scope

Use HTML, CSS, and plain JavaScript with browser local storage. Use a local web server for preview and testing. Keep the code readable and use separate HTML, CSS, and JS files. The internship requires adding, editing, and deleting tasks. Include a completion checkbox for everyday use.

## Stage 1 — Interface

Build one responsive page titled “My Tasks.” Put a labeled task input and Add button above the list. Each row has a checkbox, task text, Edit, and Delete. Show a short empty-state message when the list is empty.

Use a centered column, generous spacing, clear typography, and one accent color. Use an off-white surface with dark text in light mode and charcoal with pale text in dark mode. Start with the device theme and remember manual changes. Check contrast for text, buttons, and focus indicators in both themes. Make controls comfortable to tap and keyboard accessible. Wrap long titles, keep actions visible on narrow screens, and respect reduced-motion preferences.

## Stage 2 — Task actions and persistence

Add tasks with Enter or Add. Trim spaces and reject blank titles. Give each task a stable ID so duplicate titles can be edited independently. Edit the title in its row with Save and Cancel. Toggle completion and delete individual tasks. Save every successful change and restore the list on reload. Render user-entered titles as text. Show a clear message if the browser cannot save changes.

### Filters, count, and Undo

- Start on All. Provide All, Active, and Completed buttons. Keep the selected filter visually distinct and expose its state with aria-pressed. A changed task should immediately appear in the correct view.
- Show the number of unfinished tasks across the whole list, even when viewing Completed. Use “1 task left” or “2 tasks left.” Distinguish an empty list (“Add your first task”) from an empty filter (“No completed tasks yet” or “No active tasks”).
- On delete, remove the task immediately and show “Task deleted” with an Undo button for eight seconds. Undo restores the same task, completion state, and original position. A second deletion replaces the previous Undo offer. Pause the timeout while the feedback has keyboard focus or the pointer is over it.
- Save and Cancel work inline. Enter saves and Escape cancels. Preserve the original title when an edit is canceled. After an action, keep keyboard focus on a useful nearby control. Provide a short inline message for an empty title.

### CSS and interaction details

- Use a fluid column up to about 720px wide. Start with 16px side padding on phones and increase space on larger screens. Group the title with the theme switch, then the add form, filter buttons and count, and task rows. Use subtle borders and consistent spacing. Let controls wrap naturally.
- Use CSS custom properties for surfaces, text, borders, accent, and focus colors. Try deep blue in light mode and a lighter blue on charcoal in dark mode. Check each foreground/background pair, including completed text and selected buttons. Target contrast of at least 4.5:1 for normal text and 3:1 for essential control boundaries and focus indicators.
- Use a readable system font, visible button labels, and approximately 44px touch targets. Show completion with a checked box and struck-through title. Give keyboard focus a clear outline. Keep transitions short (120–180ms) and honor reduced motion. Use native controls and announce task feedback with a polite live region.
- Keep startup lightweight with local CSS and JavaScript. Start with an empty list for first-time users. Put task data and theme preferences in separate app-specific storage keys. Handle unavailable storage and malformed saved data without crashing.

## Stage 3 — Verification

Test add, edit, cancel, complete, reopen, and delete. Refresh after changes, including deleting the last task. Test empty input, duplicate titles, and long text. Switch themes and reload. Check keyboard use, phone, tablet, and desktop widths, and Microsoft Edge if available. Fix issues and rerun failed checks. Report what passed and clearly identify any checks that still need manual testing.

Run this example with two tasks. Complete one and check that All shows two, Active shows one, Completed shows one, and the count says “1 task left” in every view. Delete the completed task, undo, and refresh. Verify its title, position, and checked state. Delete again, let Undo expire, and refresh to confirm deletion. Delete the final task and reload to check the empty state.

Check 320px, 390px, 768px, and 1440px viewport widths. Try a long unbroken title, 200% zoom, and keyboard-only use. Check that controls stay reachable, text wraps, and the page avoids horizontal scrolling. Check text and focus contrast in both themes and inspect the browser console for errors.

## Prompts to send separately

1. Read Task_2_To_Do_App.md fully. Summarize the requirements in simple words, then give me a three-stage implementation plan. Wait for my next prompt before coding.
2. Implement Stage 1. Open the preview and check the layout on phone and desktop in both themes. Tell me how to preview it and what you verified. Stop after Stage 1.
3. Implement Stage 2, including filters, remaining count, Undo, and local storage. Apply the CSS and interaction details throughout the app. Test the task actions and persistence. Tell me what worked and stop after Stage 2.
4. Complete Stage 3. Fix any bugs you find, retest, and give me a short checklist of results. Tell me which browser and screen sizes you actually tested.
