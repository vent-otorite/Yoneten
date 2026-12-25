/* Filter the supplied assignment records by their recorded status.
   No assignments are actually submitted or changed by this demo. */
const assignmentFilter = document.querySelector('#assignment-filter');
const assignmentRows = [...document.querySelectorAll('[data-assignment-state]')];
const assignmentCount = document.querySelector('#assignment-count');

function filterAssignments() {
  let visible = 0;
  assignmentRows.forEach(row => {
    const matches = assignmentFilter.value === 'all'
      || row.dataset.assignmentState === assignmentFilter.value;
    row.hidden = !matches;
    if (matches) visible += 1;
  });
  assignmentCount.textContent = visible + (visible === 1 ? ' assignment' : ' assignments');
}

assignmentFilter.disabled = false;
assignmentFilter.addEventListener('change', filterAssignments);
filterAssignments();
