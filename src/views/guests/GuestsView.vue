<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import api from '../../services/api'

const guests = ref([])
const editingGuestId = ref(null)

const loading = ref(false)
const submitting = ref(false)
const deletingGuestId = ref(null)

const errorMessage = ref('')
const successMessage = ref('')
const showForm = ref(false)

// Guest document management
const activeGuest = ref(null)
const guestDocuments = ref([])
const documentsLoading = ref(false)
const documentSubmitting = ref(false)
const deletingDocumentId = ref(null)
const documentError = ref('')
const documentSuccess = ref('')
const showDocumentForm = ref(false)
const selectedDocumentFile = ref(null)
const documentFileInput = ref(null)

// Document preview state
const previewDocument = ref(null)
const previewUrl = ref('')
const previewLoading = ref(false)

const documentForm = ref({
  documentType: 'PASSPORT',
  documentNumber: '',
  issuingCountry: ''
})

const guestForm = ref({
  guestType: 'INDIVIDUAL',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  nationality: '',
  preferences: '',
  notes: ''
})

// Load all guests
const fetchGuests = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await api.get('/guests')
    guests.value = response.data
  } catch (error) {
    console.error('Failed to load guests:', error)
    errorMessage.value = 'Unable to load guest records. Please try again.'
  } finally {
    loading.value = false
  }
}

// Reset guest form
const resetGuestForm = () => {
  guestForm.value = {
    guestType: 'INDIVIDUAL',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    nationality: '',
    preferences: '',
    notes: ''
  }
}

// Open form for editing
const startEdit = (guest) => {
  editingGuestId.value = guest.id

  guestForm.value = {
    guestType: guest.guestType,
    firstName: guest.firstName,
    lastName: guest.lastName,
    email: guest.email || '',
    phone: guest.phone || '',
    nationality: guest.nationality || '',
    preferences: guest.preferences || '',
    notes: guest.notes || ''
  }

  successMessage.value = ''
  errorMessage.value = ''
  showForm.value = true
}

// Close guest form
const closeForm = () => {
  showForm.value = false
  editingGuestId.value = null
  resetGuestForm()
}

// Register or update guest
const registerGuest = async () => {
  submitting.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const requestData = { ...guestForm.value }

    if (editingGuestId.value !== null) {
      await api.put(`/guests/${editingGuestId.value}`, requestData)
      successMessage.value = 'Guest updated successfully.'
    } else {
      await api.post('/guests', requestData)
      successMessage.value = 'Guest registered successfully.'
    }

    closeForm()
    await fetchGuests()

  } catch (error) {
    console.error('Failed to save guest:', error)

    errorMessage.value =
      error.response?.data?.message ||
      'Unable to save guest. Please check the information and try again.'

  } finally {
    submitting.value = false
  }
}

// Delete guest
const deleteGuest = async (guest) => {
  const confirmed = window.confirm(
    `Are you sure you want to delete ${guest.firstName} ${guest.lastName}?`
  )

  if (!confirmed) return

  deletingGuestId.value = guest.id
  errorMessage.value = ''
  successMessage.value = ''

  try {
    await api.delete(`/guests/${guest.id}`)

    successMessage.value = 'Guest deleted successfully.'

    if (editingGuestId.value === guest.id) {
      closeForm()
    }

    if (activeGuest.value?.id === guest.id) {
      closeDocuments()
    }

    await fetchGuests()

  } catch (error) {
    console.error('Failed to delete guest:', error)

    errorMessage.value =
      error.response?.data?.message ||
      'Unable to delete guest. Please try again.'

  } finally {
    deletingGuestId.value = null
  }
}

// Reset document form
const resetDocumentForm = () => {
  documentForm.value = {
    documentType: 'PASSPORT',
    documentNumber: '',
    issuingCountry: ''
  }

  selectedDocumentFile.value = null

  if (documentFileInput.value) {
    documentFileInput.value.value = ''
  }
}

// Validate the selected scanned document before upload
const handleDocumentFileChange = (event) => {
  const file = event.target.files?.[0] || null

  if (!file) {
    selectedDocumentFile.value = null
    return
  }

  const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png']
  const extension = file.name.split('.').pop()?.toLowerCase()

  if (!allowedExtensions.includes(extension)) {
    documentError.value = 'Only PDF, JPG, JPEG and PNG files are allowed.'
    event.target.value = ''
    selectedDocumentFile.value = null
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    documentError.value = 'The selected file exceeds the 5 MB limit.'
    event.target.value = ''
    selectedDocumentFile.value = null
    return
  }

  documentError.value = ''
  selectedDocumentFile.value = file
}

// Release a previously created browser preview URL
const clearDocumentPreview = () => {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
  }

  previewUrl.value = ''
  previewDocument.value = null
}

// Close document panel
const closeDocuments = () => {
  clearDocumentPreview()
  activeGuest.value = null
  guestDocuments.value = []
  showDocumentForm.value = false
  documentError.value = ''
  documentSuccess.value = ''
  resetDocumentForm()
}

// Load documents belonging to a guest
const openDocuments = async (guest) => {
  if (activeGuest.value?.id === guest.id) {
    closeDocuments()
    return
  }

  clearDocumentPreview()
  activeGuest.value = guest
  guestDocuments.value = []
  showDocumentForm.value = false
  documentError.value = ''
  documentSuccess.value = ''
  resetDocumentForm()

  await fetchGuestDocuments()
}

// Fetch guest documents
const fetchGuestDocuments = async () => {
  if (!activeGuest.value) return

  documentsLoading.value = true
  documentError.value = ''

  try {
    const response = await api.get(
      `/guests/${activeGuest.value.id}/documents`
    )

    guestDocuments.value = response.data

  } catch (error) {
    console.error('Failed to load guest documents:', error)

    documentError.value =
      error.response?.data?.message ||
      'Unable to load guest documents. Please try again.'

  } finally {
    documentsLoading.value = false
  }
}

// Add document metadata, with an optional scanned file
const addGuestDocument = async () => {
  if (!activeGuest.value) return

  documentSubmitting.value = true
  documentError.value = ''
  documentSuccess.value = ''

  try {
    const requestData = {
      ...documentForm.value,
      documentNumber: documentForm.value.documentNumber.trim(),
      issuingCountry: documentForm.value.issuingCountry.trim()
    }

    if (selectedDocumentFile.value) {
      // Multipart upload: metadata and scanned file are sent together
      const formData = new FormData()
      formData.append('documentType', requestData.documentType)
      formData.append('documentNumber', requestData.documentNumber)
      formData.append('issuingCountry', requestData.issuingCountry)
      formData.append('file', selectedDocumentFile.value)

      await api.post(
        `/guests/${activeGuest.value.id}/documents/upload`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      )

      documentSuccess.value = 'Guest document and scanned file uploaded successfully.'
    } else {
      // Preserve the existing metadata-only document endpoint
      await api.post(
        `/guests/${activeGuest.value.id}/documents`,
        requestData
      )

      documentSuccess.value = 'Guest document added successfully.'
    }

    resetDocumentForm()
    showDocumentForm.value = false
    await fetchGuestDocuments()

  } catch (error) {
    console.error('Failed to add guest document:', error)

    documentError.value =
      error.response?.data?.message ||
      'Unable to save guest document. Please check the information and try again.'

  } finally {
    documentSubmitting.value = false
  }
}

// Preview a scanned PDF or image using the authenticated Axios client
const previewGuestDocument = async (document) => {
  if (!activeGuest.value || !document.fileUploaded) return

  clearDocumentPreview()
  previewLoading.value = true
  documentError.value = ''

  try {
    const response = await api.get(
      `/guests/${activeGuest.value.id}/documents/${document.id}/file`,
      { responseType: 'blob' }
    )

    const contentType =
      document.contentType ||
      response.headers['content-type'] ||
      'application/octet-stream'

    const fileBlob = new Blob([response.data], { type: contentType })
    previewUrl.value = URL.createObjectURL(fileBlob)
    previewDocument.value = document

  } catch (error) {
    console.error('Failed to preview guest document:', error)
    documentError.value =
      error.response?.data?.message ||
      'Unable to preview this document. Please try again.'
  } finally {
    previewLoading.value = false
  }
}

// Download a scanned document through the authenticated Axios client
const downloadGuestDocument = async (document) => {
  if (!activeGuest.value || !document.fileUploaded) return

  documentError.value = ''

  try {
    const response = await api.get(
      `/guests/${activeGuest.value.id}/documents/${document.id}/download`,
      { responseType: 'blob' }
    )

    const contentType =
      document.contentType ||
      response.headers['content-type'] ||
      'application/octet-stream'

    const fileBlob = new Blob([response.data], { type: contentType })
    const downloadUrl = URL.createObjectURL(fileBlob)
    const link = window.document.createElement('a')

    link.href = downloadUrl
    link.download = document.originalFileName || `guest-document-${document.id}`
    window.document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)

  } catch (error) {
    console.error('Failed to download guest document:', error)
    documentError.value =
      error.response?.data?.message ||
      'Unable to download this document. Please try again.'
  }
}

// Delete a guest document
const deleteGuestDocument = async (document) => {
  const confirmed = window.confirm(
    `Are you sure you want to delete this ${document.documentType} document?`
  )

  if (!confirmed) return

  deletingDocumentId.value = document.id
  documentError.value = ''
  documentSuccess.value = ''

  try {
    await api.delete(
      `/guests/${activeGuest.value.id}/documents/${document.id}`
    )

    documentSuccess.value = 'Guest document deleted successfully.'

    if (previewDocument.value?.id === document.id) {
      clearDocumentPreview()
    }

    await fetchGuestDocuments()

  } catch (error) {
    console.error('Failed to delete guest document:', error)

    documentError.value =
      error.response?.data?.message ||
      'Unable to delete guest document. Please try again.'

  } finally {
    deletingDocumentId.value = null
  }
}

// Load guests when page opens
onMounted(() => {
  fetchGuests()
})

onBeforeUnmount(() => {
  clearDocumentPreview()
})
</script>

<template>
  <section class="guests-page">

    <!-- Page header -->
    <div class="page-header">
      <div>
        <h1>Guest Management</h1>
        <p>Manage hotel guest information</p>
      </div>

      <div class="header-actions">
        <button
          class="register-button"
          @click="showForm ? closeForm() : showForm = true"
        >
          {{ showForm ? 'Close Form' : 'Register Guest' }}
        </button>

        <button
          class="refresh-button"
          @click="fetchGuests"
          :disabled="loading"
        >
          {{ loading ? 'Loading...' : 'Refresh' }}
        </button>
      </div>
    </div>

    <!-- Guest messages -->
    <div v-if="successMessage" class="success-message">
      {{ successMessage }}
    </div>

    <div v-if="errorMessage" class="error-message">
      {{ errorMessage }}
    </div>

    <!-- Guest registration and editing form -->
    <div v-if="showForm" class="form-container">
      <h2>
        {{ editingGuestId ? 'Edit Guest' : 'Register New Guest' }}
      </h2>

      <form @submit.prevent="registerGuest">
        <div class="form-grid">

          <div class="form-group">
            <label for="guestType">Guest Type *</label>
            <select
              id="guestType"
              v-model="guestForm.guestType"
              required
            >
              <option value="INDIVIDUAL">Individual</option>
              <option value="CORPORATE">Corporate</option>
            </select>
          </div>

          <div class="form-group">
            <label for="firstName">First Name *</label>
            <input
              id="firstName"
              type="text"
              v-model="guestForm.firstName"
              maxlength="100"
              required
            />
          </div>

          <div class="form-group">
            <label for="lastName">Last Name *</label>
            <input
              id="lastName"
              type="text"
              v-model="guestForm.lastName"
              maxlength="100"
              required
            />
          </div>

          <div class="form-group">
            <label for="email">Email</label>
            <input
              id="email"
              type="email"
              v-model="guestForm.email"
              maxlength="150"
            />
          </div>

          <div class="form-group">
            <label for="phone">Phone</label>
            <input
              id="phone"
              type="tel"
              v-model="guestForm.phone"
              maxlength="30"
            />
          </div>

          <div class="form-group">
            <label for="nationality">Nationality</label>
            <input
              id="nationality"
              type="text"
              v-model="guestForm.nationality"
              maxlength="100"
            />
          </div>

          <div class="form-group full-width">
            <label for="preferences">Preferences</label>
            <textarea
              id="preferences"
              v-model="guestForm.preferences"
              maxlength="500"
              rows="2"
            ></textarea>
          </div>

          <div class="form-group full-width">
            <label for="notes">Notes</label>
            <textarea
              id="notes"
              v-model="guestForm.notes"
              maxlength="1000"
              rows="3"
            ></textarea>
          </div>

        </div>

        <div class="form-actions">
          <button
            type="button"
            class="cancel-button"
            @click="closeForm"
          >
            Cancel
          </button>

          <button
            type="submit"
            class="submit-button"
            :disabled="submitting"
          >
            {{ submitting ? 'Saving...' : (editingGuestId ? 'Update Guest' : 'Register Guest') }}
          </button>
        </div>
      </form>
    </div>

    <!-- Guest list -->
    <div v-if="loading" class="message">
      Loading guest records...
    </div>

    <div v-else-if="guests.length === 0" class="message">
      No guest records found.
    </div>

    <div v-else class="table-container">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Guest Name</th>
            <th>Guest Type</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Nationality</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="guest in guests"
            :key="guest.id"
          >
            <td>{{ guest.id }}</td>
            <td>{{ guest.firstName }} {{ guest.lastName }}</td>
            <td>{{ guest.guestType }}</td>
            <td>{{ guest.email || '-' }}</td>
            <td>{{ guest.phone || '-' }}</td>
            <td>{{ guest.nationality || '-' }}</td>

            <td>
              <span
                class="status"
                :class="guest.status?.toLowerCase()"
              >
                {{ guest.status }}
              </span>
            </td>

            <td class="action-buttons">
              <button
                class="edit-button"
                @click="startEdit(guest)"
                :disabled="deletingGuestId !== null"
              >
                Edit
              </button>

              <button
                class="documents-button"
                @click="openDocuments(guest)"
                :disabled="deletingGuestId !== null"
              >
                {{ activeGuest?.id === guest.id ? 'Close Documents' : 'Documents' }}
              </button>

              <button
                class="delete-button"
                @click="deleteGuest(guest)"
                :disabled="deletingGuestId !== null"
              >
                {{ deletingGuestId === guest.id ? 'Deleting...' : 'Delete' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Guest document management -->
    <div
      v-if="activeGuest"
      class="documents-container"
    >
      <div class="documents-header">
        <div>
          <h2>Guest Documents</h2>
          <p>
            {{ activeGuest.firstName }} {{ activeGuest.lastName }}
            (Guest ID: {{ activeGuest.id }})
          </p>
        </div>

        <button
          class="register-button"
          @click="showDocumentForm = !showDocumentForm"
        >
          {{ showDocumentForm ? 'Close Form' : 'Add Document' }}
        </button>
      </div>

      <div v-if="documentSuccess" class="success-message">
        {{ documentSuccess }}
      </div>

      <div v-if="documentError" class="error-message">
        {{ documentError }}
      </div>

      <!-- Add document form -->
      <div v-if="showDocumentForm" class="document-form">
        <h3>Add Guest Document</h3>

        <form @submit.prevent="addGuestDocument">
          <div class="form-grid">

            <div class="form-group">
              <label for="documentType">Document Type *</label>
              <select
                id="documentType"
                v-model="documentForm.documentType"
                required
              >
                <option value="PASSPORT">Passport</option>
                <option value="NATIONAL_ID">National ID</option>
                <option value="DRIVING_LICENSE">Driving Licence</option>
              </select>
            </div>

            <div class="form-group">
              <label for="documentNumber">Document Number *</label>
              <input
                id="documentNumber"
                type="text"
                v-model="documentForm.documentNumber"
                maxlength="100"
                required
              />
            </div>

            <div class="form-group">
              <label for="issuingCountry">Issuing Country</label>
              <input
                id="issuingCountry"
                type="text"
                v-model="documentForm.issuingCountry"
                maxlength="100"
              />
            </div>

            <div class="form-group full-width">
              <label for="documentFile">Scanned Document (PDF, JPG, JPEG or PNG)</label>
              <input
                id="documentFile"
                ref="documentFileInput"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                @change="handleDocumentFileChange"
              />
              <small class="file-help">
                Optional. Maximum file size: 5 MB. Leave empty to save document details only.
              </small>
              <small v-if="selectedDocumentFile" class="file-selected">
                Selected: {{ selectedDocumentFile.name }}
              </small>
            </div>

          </div>

          <div class="form-actions">
            <button
              type="button"
              class="cancel-button"
              @click="showDocumentForm = false; resetDocumentForm(); documentError = ''"
            >
              Cancel
            </button>

            <button
              type="submit"
              class="submit-button"
              :disabled="documentSubmitting"
            >
              {{
                documentSubmitting
                  ? (selectedDocumentFile ? 'Uploading...' : 'Saving...')
                  : (selectedDocumentFile ? 'Upload Document' : 'Save Document')
              }}
            </button>
          </div>
        </form>
      </div>

      <!-- Document list -->
      <div v-if="documentsLoading" class="message">
        Loading guest documents...
      </div>

      <div
        v-else-if="guestDocuments.length === 0"
        class="message"
      >
        No documents registered for this guest.
      </div>

      <div
        v-else
        class="table-container"
      >
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Document Type</th>
              <th>Document Number</th>
              <th>Issuing Country</th>
              <th>Scanned File</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="document in guestDocuments"
              :key="document.id"
            >
              <td>{{ document.id }}</td>
              <td>{{ document.documentType }}</td>
              <td>{{ document.documentNumber }}</td>
              <td>{{ document.issuingCountry || '-' }}</td>
              <td>
                <span v-if="document.fileUploaded" class="file-status">
                  {{ document.originalFileName }}
                </span>
                <span v-else class="metadata-status">Metadata only</span>
              </td>

              <td class="document-action-buttons">
                <template v-if="document.fileUploaded">
                  <button
                    class="preview-button"
                    @click="previewGuestDocument(document)"
                    :disabled="previewLoading || deletingDocumentId !== null"
                  >
                    Preview
                  </button>
                  <button
                    class="download-button"
                    @click="downloadGuestDocument(document)"
                    :disabled="deletingDocumentId !== null"
                  >
                    Download
                  </button>
                </template>
                <button
                  class="delete-button"
                  @click="deleteGuestDocument(document)"
                  :disabled="deletingDocumentId !== null"
                >
                  {{ deletingDocumentId === document.id ? 'Deleting...' : 'Delete' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="previewLoading" class="message">
        Loading document preview...
      </div>

      <!-- Scanned document preview -->
      <div v-if="previewDocument && previewUrl" class="document-preview">
        <div class="preview-header">
          <div>
            <h3>Document Preview</h3>
            <p>{{ previewDocument.originalFileName }}</p>
          </div>
          <button class="cancel-button" @click="clearDocumentPreview">
            Close Preview
          </button>
        </div>

        <iframe
          v-if="previewDocument.contentType === 'application/pdf'"
          :src="previewUrl"
          class="pdf-preview"
          title="Guest document PDF preview"
        ></iframe>

        <img
          v-else
          :src="previewUrl"
          :alt="previewDocument.originalFileName || 'Guest document preview'"
          class="image-preview"
        />
      </div>

    </div>

  </section>
</template>

<style scoped>
.guests-page {
  width: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.page-header h1 {
  margin: 0 0 6px;
  color: #0f172a;
}

.page-header p {
  margin: 0;
  color: #64748b;
}

.header-actions,
.form-actions {
  display: flex;
  gap: 10px;
}

.register-button,
.refresh-button,
.submit-button,
.cancel-button,
.edit-button,
.delete-button,
.documents-button {
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.register-button,
.submit-button {
  background: #2563eb;
  color: white;
}

.refresh-button,
.cancel-button {
  background: #e2e8f0;
  color: #334155;
}

.edit-button {
  padding: 6px 12px;
  background: #e0e7ff;
  color: #3730a3;
}

.documents-button {
  padding: 6px 12px;
  background: #dbeafe;
  color: #1d4ed8;
}

.delete-button {
  padding: 6px 12px;
  background: #fee2e2;
  color: #991b1b;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.form-container,
.documents-container {
  padding: 24px;
  margin-bottom: 24px;
  background: white;
  border-radius: 8px;
}

.form-container h2,
.documents-container h2 {
  margin: 0 0 20px;
  color: #0f172a;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.form-group label {
  color: #334155;
  font-size: 14px;
  font-weight: 600;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font: inherit;
}

.form-group textarea {
  resize: vertical;
}

.full-width {
  grid-column: 1 / -1;
}

.form-actions {
  justify-content: flex-end;
  margin-top: 22px;
}

.message,
.success-message,
.error-message {
  padding: 16px;
  margin-bottom: 16px;
  border-radius: 8px;
}

.message {
  color: #64748b;
  background: white;
}

.success-message {
  color: #166534;
  background: #dcfce7;
}

.error-message {
  color: #b91c1c;
  background: #fef2f2;
}

.table-container {
  width: 100%;
  overflow-x: auto;
  background: white;
  border-radius: 8px;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

th,
td {
  padding: 14px 16px;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}

th {
  background: #f8fafc;
  color: #475569;
  font-size: 13px;
}

td {
  color: #334155;
  font-size: 14px;
}

.status {
  display: inline-block;
  padding: 5px 9px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  background: #e2e8f0;
  color: #334155;
}

.status.active {
  background: #dcfce7;
  color: #166534;
}

.status.inactive {
  background: #f1f5f9;
  color: #475569;
}

.status.blacklisted {
  background: #fee2e2;
  color: #991b1b;
}

/* Guest document section */
.documents-container {
  margin-top: 24px;
}

.documents-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.documents-header h2 {
  margin-bottom: 6px;
}

.documents-header p {
  margin: 0;
  color: #64748b;
}

.document-form {
  padding: 20px;
  margin-bottom: 20px;
  background: #f8fafc;
  border-radius: 8px;
}

.document-form h3 {
  margin: 0 0 18px;
  color: #0f172a;
}

.file-help,
.file-selected {
  color: #64748b;
  font-size: 12px;
}

.file-selected {
  color: #166534;
  font-weight: 600;
}

.file-status {
  color: #166534;
  font-size: 13px;
}

.metadata-status {
  color: #64748b;
  font-size: 13px;
}

.document-action-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-button,
.download-button {
  padding: 6px 12px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.preview-button {
  background: #e0f2fe;
  color: #075985;
}

.download-button {
  background: #dcfce7;
  color: #166534;
}

.document-preview {
  margin-top: 20px;
  padding: 20px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.preview-header h3 {
  margin: 0 0 5px;
  color: #0f172a;
}

.preview-header p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.pdf-preview {
  display: block;
  width: 100%;
  height: 650px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: white;
}

.image-preview {
  display: block;
  max-width: 100%;
  max-height: 650px;
  margin: 0 auto;
  object-fit: contain;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
}

@media (max-width: 700px) {
  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .documents-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .full-width {
    grid-column: auto;
  }

  .action-buttons,
  .document-action-buttons {
    flex-wrap: wrap;
  }

  .preview-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .pdf-preview {
    height: 450px;
  }
}
</style>
