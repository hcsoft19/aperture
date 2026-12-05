export type DirectoryPatient = {
  id: string;
  firstName: string;
  lastName: string;
  contactEmail: string | null;
};

export function filterDirectoryPatients(patients: DirectoryPatient[], raw: string) {
  const term = raw.trim().toLowerCase().replace(/\s+/g, " ");

  if (!term) {
    return patients;
  }

  return patients.filter((patient) => {
    const name = `${patient.firstName} ${patient.lastName}`.toLowerCase();
    const email = patient.contactEmail?.toLowerCase() ?? "";
    return name.includes(term) || email.includes(term);
  });
}

export function patientInitials(firstName: string, lastName: string) {
  const initials = `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase();
  return initials || "?";
}

export function patientsHref(templateId: string | null) {
  return templateId
    ? `/patients?template=${encodeURIComponent(templateId)}`
    : "/patients";
}

export function patientChartHref(patientId: string, templateId: string | null) {
  if (!templateId) {
    return `/patients/${patientId}`;
  }

  return `/patients/${encodeURIComponent(patientId)}/treatments/new?template=${encodeURIComponent(templateId)}`;
}
