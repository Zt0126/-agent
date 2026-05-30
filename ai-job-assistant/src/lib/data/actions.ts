"use server"

import type { JobStatus, JobHiringStatus, OrganizationRole } from "@/types"
import type { AnalyzeInput } from "@/lib/services/ai"
import {
  acceptInvite,
  batchComputeMatchScores,
  createOrganization,
  createResume,
  deleteJob,
  deleteAnalysis,
  importJobs,
  inviteMember,
  listFavoriteJobs,
  listJobApplications,
  listJobs,
  listResumes,
  recordJobExport,
  refreshJobListings,
  refreshPositionsData,
  runAnalysis,
  updateJobFavorite,
  updateJobHiringStatus,
  updateJobStatus,
  upsertJobApplication,
  type CreateResumeInput,
  type ImportJobInput,
} from "."

export async function createOrganizationAction(input: { name: string; domain?: string }) {
  return createOrganization(input)
}

export async function inviteMemberAction(input: { email: string; role: Exclude<OrganizationRole, "platform_admin"> }) {
  return inviteMember(input)
}

export async function acceptInviteAction(token: string) {
  return acceptInvite(token)
}

export async function importJobsAction(jobs: ImportJobInput[]) {
  return importJobs(jobs)
}

export async function createResumeAction(input: CreateResumeInput) {
  return createResume(input)
}

export async function runAnalysisAction(
  input: AnalyzeInput,
  opts?: { jobId?: string | null; resumeId?: string | null },
) {
  return runAnalysis(input, opts)
}

export async function setJobStatusAction(jobId: string, status: JobStatus) {
  await updateJobStatus(jobId, status)
}

export async function setJobFavoriteAction(jobId: string, isFavorite: boolean) {
  await updateJobFavorite(jobId, isFavorite)
}

export async function deleteJobAction(jobId: string) {
  await deleteJob(jobId)
}

export async function recordJobExportAction(jobIds: string[]) {
  await recordJobExport(jobIds)
}

export async function deleteAnalysisAction(analysisId: string) {
  await deleteAnalysis(analysisId)
}

export async function listJobsAction() {
  return listJobs()
}

export async function setJobHiringStatusAction(jobId: string, hiringStatus: JobHiringStatus) {
  await updateJobHiringStatus(jobId, hiringStatus)
}

export async function listFavoriteJobsAction() {
  return listFavoriteJobs()
}

export async function refreshPositionsAction() {
  return refreshPositionsData()
}

export async function refreshJobsAction(jobs: ImportJobInput[]) {
  return refreshJobListings(jobs)
}

export async function upsertJobApplicationAction(jobId: string, status: JobStatus, resumeId?: string | null) {
  await upsertJobApplication(jobId, status, resumeId)
}

export async function listJobApplicationsAction() {
  return listJobApplications()
}

export async function listResumesAction() {
  return listResumes()
}

export async function batchComputeMatchScoresAction(resumeText: string) {
  return batchComputeMatchScores(resumeText)
}
