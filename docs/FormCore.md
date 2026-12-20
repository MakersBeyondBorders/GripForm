# FormCore 1 · Makerspace guide

## Try the sample in two minutes

1. Open Gripform-Offline.html. Choose **Projects → Makerspace**.
2. Under **Import a team exchange** choose examples/FormCore/Field-kit.formcore.json. Confirm the preview. This example contains four revisions and one resolved fork.
3. Select the last revision by Maker 3. Compare against Maker 1’s review to see the move from a single sleeve to a flexible jacket. Choose **Load this grip** to inspect the design. Undo returns to the previous grip.
4. Edit the grip, return to Makerspace and open Field kit 07. Choose the intended parent, **New revision → Current editor**, and check the highlighted differences. Enter a maker alias, stage and note. Save. Use **Selected revision** for a review or assignment without design changes.

## Work across sites

For new work choose **Start with current grip**. Link one Frameform project JSON and one BrailleForm project JSON if needed. Save and send the **FormCore JSON** to the other makers through a channel you trust. Each maker imports this file, adds revisions and exports their copy. Save a backup outside the browser. Reloading a file under another path or origin can give you separate local storage.

Import the returned JSON on the original device. Matching IDs add unseen revisions. A duplicate import leaves one copy of each revision. Different records with the same ID cause the import to fail. Two independent edits become two active branches. Select one active branch, choose **Resolve branches** and review the second. Choose the source file per app. Record the reason for the choice. Merge additional branches in pairs. To combine individual dimensions, edit a grip and record another revision. Earlier revisions remain accessible.

**Handoff ZIP** rebuilds the selected grip independently of the current editor. Read Work-order.txt for the revision ID. Use grip/ for fabrication, native/ for the selected editable files and team.formcore.json to continue the complete history. Open the frame and label in their respective applications, review them there and relink saved JSON when recording a new revision. Gripform does not manufacture the frame or label. Material workshop inputs, local trials and unsaved edits are separate.

## Privacy and scope

Use aliases and anonymous project codes. Review every linked project. Both exchange formats include the full history, including notes and previously unlinked files. For a minimal handoff, load a grip and create a fresh project with only the intended links. Keep sensitive notes outside shared records. Files are ordinary unencrypted JSON and ZIP. Maker names are self-reported. A stage is a planning label and gives no assurance of safety, approval or identity. No cloud sync, accounts, permissions or live editing are provided.

## Integration contract

The dependency-free module src/formcore.js defines the exchange, native file identification, comparison and merge rules. The current host is Gripform. Frameform and BrailleForm exchange native JSON through the host. No changes to their installations are required.

- A UTF-8 JSON document has format "FormCore", schema 1, an opaque 24-hex id, name and revisions in parent-first order. One root is required. Maximum 200 records and 12 MB compact JSON.
- A revision has id, parents (zero, one or two IDs), time, by, owner, stage, note and files. Stages are Design, Review, Fabrication, Trial, Rework and Closed. Current branches are revisions without children. Identify records by full IDs across devices. Display order and short IDs are local conveniences.
- files maps Gripform, Frameform and BrailleForm to original JSON strings. Gripform is required. Use native schema 1 or 2 for Gripform and BrailleForm and Frameform millimeter schemas 1–3. Link inputs up to 1 MiB. Recognition checks structure. Use the originating app for detailed validation. Frameform differences compare design fields. Long values in the comparison are shortened for display.
- Keep an existing record unchanged when relaying it. The importer compares serialized records, including field order. Merge writes use a single IndexedDB transaction. Local storage is origin-specific and quota-limited.

## Sample provenance

Field kit 07 is a synthetic workflow exercise. Its frame comes from the Frameform 2.4.0 Field trial 01 example. Its Coffee label is the BrailleForm 1.9.0-rc.1 Pantry label demo, CC BY 4.0. Retain its attribution and license. The pairing illustrates file exchange only. The example has no physical test history.
