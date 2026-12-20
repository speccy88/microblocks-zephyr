# Touch workspace and offline simulation

## Scope and acceptance criteria

- Keep the upstream JavaScript IDE, projects, palette, connection handshake
  and compiler intact. Layer controls on the actual workspace, in both phone
  orientations. Preserve the native app and board-server transport boundaries.
- Make category labels legible and reachable without relying on color. Show
  actual category names to assistive technology. Make the main controls at
  least 44 CSS pixels, with visible focus and safe-area clearance. Use the
  browser language for a first visit when supported, preserving user choices.
- Drag the background with one finger. Keep blocks draggable. Pinch around
  the moving midpoint without editing or uploading a project. Provide tap
  alternatives for zoom, restoring 100% and framing the scripts. Expose the
  optional pan lock with text and an explicit exit.
- On Pages, run real compiled blocks on a local virtual board by explicit
  choice. Offer an editable example for empty workspaces only. Keep play
  and stop gated by the selected, ready transport. A virtual board must
  never imply support for a physical device, its pins or its peripherals.
- Support standalone launch under the Pages subpath, including the first
  offline reload after the cache is ready. Keep the offline worker away
  from LAN connections, device servers, other projects and user files.
- Test portrait, landscape, language changes, palette, menu, taps, drag,
  pinch, cancellation, simulator execution, project preservation and
  offline startup. Browser tests do not establish physical iPhone acceptance.

## Using the controls

- On small screens, tap **Blocks** to show the category row. Swipe the
  row or tap **All** for a full list of currently available categories.
  Selecting a category reuses the editor’s target and library filters.
- Drag blocks into the workspace or tap **Add** and choose one complete
  template. A tap adds a separate script below existing scripts and frames
  the project. Drag it into a stack to connect it. Undo removes the addition.
- The lower dock keeps **−**, **+** and **Fit scripts** in reach. Tap the
  percentage to reset to 100%. The fit command centers scripts at up to
  150%, avoiding the simulator where possible. A large project at the
  50% minimum may still require panning. Use **Pan without moving blocks**
  in the menu to pan through dense scripts. Tap **Resume editing** to exit.
- On Pages, **Simulator** opens Boardie. In an empty project **Try an
  example** adds three editable scripts and runs them. Button A shows a
  happy face, B a sad one. Run displays the heart again. Minimize keeps
  the program running. Closing Boardie ends that virtual machine session.
  Save the project as a .ubp file to keep it across browsers.
- The accessible controls do not turn the underlying Morphic canvas into
  a complete screen-reader editor. Block connections, slot edits and
  complex rearrangements still require canvas interaction. The browser
  simulator supports its virtual display, buttons and touch input. It
  does not emulate physical GPIO, board sensors, microphones or networking.
