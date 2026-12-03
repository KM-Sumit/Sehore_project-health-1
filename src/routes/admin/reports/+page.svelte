<script lang="ts">
	import { untrack } from 'svelte';
	import {
		FileUp,
		Search,
		User,
		Phone,
		Mail,
		FileText,
		Eye,
		Download,
		Trash2,
		CheckCircle2,
		AlertCircle,
		X,
		Calendar,
		Filter,
		Upload,
		RefreshCw
	} from 'lucide-svelte';
	import Button from '$components/Button.svelte';
	import Badge from '$components/Badge.svelte';
	import Modal from '$components/Modal.svelte';
	import { addToast } from '$utils/toast';

	interface PatientSummary {
		id: string;
		name: string;
		email: string;
		phone: string | null;
	}

	interface PatientBookingOption {
		id: string;
		collectionDate: string;
		collectionSlot: string;
		status: string;
		tests: Array<{ id: string; name: string }>;
	}

	interface UploadedReportRow {
		id: string;
		userId: string | null;
		bookingId: string | null;
		reportTitle: string | null;
		testName: string | null;
		reportDate: string | null;
		remarks: string | null;
		resultSummary: string | null;
		originalFileName: string | null;
		fileSize: number | null;
		uploadedAt: string | Date;
		patientName: string;
		patientEmail: string;
		patientPhone: string | null;
	}

	const MAX_BYTES = 10 * 1024 * 1024;

	let { data } = $props();

	function todayIso(): string {
		const now = new Date();
		const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
		return local.toISOString().split('T')[0];
	}

	// ── Patient Search & Selection ──
	let patientSearch = $state('');
	let patients = $state<PatientSummary[]>(untrack(() => data.initialPatients ?? []));
	let searchingPatients = $state(false);
	let selectedPatient = $state<PatientSummary | null>(null);
	let patientBookings = $state<PatientBookingOption[]>([]);
	let loadingPatientBookings = $state(false);
	let selectedBookingId = $state('');

	// ── Report Upload Form ──
	let reportTitle = $state('');
	let testName = $state('');
	let reportDate = $state(todayIso());
	let remarks = $state('');
	let selectedFile = $state<File | null>(null);
	let localPreviewUrl = $state<string | null>(null);
	let localPreviewModalOpen = $state(false);
	let fileInputEl = $state<HTMLInputElement | null>(null);

	let uploading = $state(false);
	let uploadProgress = $state(0);
	let uploadError = $state('');
	let uploadSuccess = $state('');

	// ── Reports Management & Filtering ──
	let reportsList = $state<UploadedReportRow[]>(untrack(() => data.initialReports ?? []));
	let loadingReports = $state(false);
	let reportQuery = $state('');
	let filterTestName = $state('');
	let filterDateFrom = $state('');
	let filterDateTo = $state('');

	// ── Preview & Delete Modals ──
	let previewReport = $state<UploadedReportRow | null>(null);
	let previewModalOpen = $state(false);
	let deleteTarget = $state<UploadedReportRow | null>(null);
	let deleteModalOpen = $state(false);
	let deleteConfirmText = $state('');
	let deleting = $state(false);

	let searchDebounce: ReturnType<typeof setTimeout> | null = null;

	function formatFileSize(bytes?: number | null): string {
		if (!bytes || bytes <= 0) return '—';
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
	}

	function formatDateTime(value: string | Date): string {
		const d = new Date(value);
		if (Number.isNaN(d.getTime())) return String(value);
		return d.toLocaleDateString('en-IN', {
			day: '2-digit',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function handlePatientSearchInput() {
		if (searchDebounce) clearTimeout(searchDebounce);
		searchDebounce = setTimeout(() => {
			fetchPatients(patientSearch);
		}, 250);
	}

	async function fetchPatients(query: string) {
		searchingPatients = true;
		try {
			const res = await fetch(`/api/admin/patients?q=${encodeURIComponent(query.trim())}`);
			const payload = await res.json();
			if (res.ok && Array.isArray(payload.patients)) {
				patients = payload.patients;
			}
		} catch (err) {
			console.error('Patient search error:', err);
		} finally {
			searchingPatients = false;
		}
	}

	async function selectPatient(p: PatientSummary) {
		selectedPatient = p;
		selectedBookingId = '';
		patientBookings = [];
		uploadError = '';
		loadingPatientBookings = true;
		try {
			const res = await fetch(`/api/admin/patients?patientId=${encodeURIComponent(p.id)}`);
			const payload = await res.json();
			if (res.ok && Array.isArray(payload.bookings)) {
				patientBookings = payload.bookings;
			}
		} catch (err) {
			console.warn('Could not load patient bookings:', err);
		} finally {
			loadingPatientBookings = false;
		}
	}

	function clearSelectedPatient() {
		selectedPatient = null;
		selectedBookingId = '';
		patientBookings = [];
	}

	function handleBookingSelectionChange() {
		if (!selectedBookingId) return;
		const booking = patientBookings.find((b) => b.id === selectedBookingId);
		if (booking && booking.tests.length > 0 && !testName.trim()) {
			testName = booking.tests.map((t) => t.name).join(', ').slice(0, 120);
		}
	}

	function setSelectedPdf(file: File | null) {
		uploadError = '';
		uploadSuccess = '';
		if (localPreviewUrl) {
			URL.revokeObjectURL(localPreviewUrl);
			localPreviewUrl = null;
		}
		if (!file) {
			selectedFile = null;
			return;
		}

		const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
		const isPdfMime = !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';
		if (!isPdfExt || !isPdfMime) {
			uploadError = 'Invalid file format. Please choose a valid PDF (.pdf) document.';
			selectedFile = null;
			if (fileInputEl) fileInputEl.value = '';
			return;
		}

		if (file.size === 0) {
			uploadError = 'Selected PDF file is empty.';
			selectedFile = null;
			if (fileInputEl) fileInputEl.value = '';
			return;
		}

		if (file.size > MAX_BYTES) {
			uploadError = `PDF size (${formatFileSize(file.size)}) exceeds the 10 MB limit.`;
			selectedFile = null;
			if (fileInputEl) fileInputEl.value = '';
			return;
		}

		selectedFile = file;
		localPreviewUrl = URL.createObjectURL(file);

		if (!reportTitle.trim()) {
			reportTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
		}
	}

	function handleFileInputChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		setSelectedPdf(input.files?.[0] ?? null);
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		const dropped = event.dataTransfer?.files?.[0] ?? null;
		setSelectedPdf(dropped);
	}

	$effect(() => {
		return () => {
			if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
		};
	});

	async function handleUploadSubmit(event: SubmitEvent) {
		event.preventDefault();
		uploadError = '';
		uploadSuccess = '';

		if (!selectedPatient) {
			uploadError = 'Please search and select a registered patient first.';
			return;
		}
		if (reportTitle.trim().length < 2) {
			uploadError = 'Please enter a valid report title (at least 2 characters).';
			return;
		}
		if (testName.trim().length < 2) {
			uploadError = 'Please enter the test name (at least 2 characters).';
			return;
		}
		if (!reportDate) {
			uploadError = 'Please select the report date.';
			return;
		}
		if (!selectedFile) {
			uploadError = 'Please select a PDF report file to upload.';
			return;
		}

		const fd = new FormData();
		fd.append('patientId', selectedPatient.id);
		fd.append('reportTitle', reportTitle.trim());
		fd.append('testName', testName.trim());
		fd.append('reportDate', reportDate);
		fd.append('remarks', remarks.trim());
		if (selectedBookingId) {
			fd.append('bookingId', selectedBookingId);
		}
		fd.append('file', selectedFile);

		uploading = true;
		uploadProgress = 0;

		try {
			const response = await new Promise<{ status: number; data: any }>((resolve, reject) => {
				const xhr = new XMLHttpRequest();
				xhr.open('POST', '/api/admin/reports');

				xhr.upload.onprogress = (e) => {
					if (e.lengthComputable && e.total > 0) {
						uploadProgress = Math.min(99, Math.round((e.loaded / e.total) * 100));
					}
				};

				xhr.onload = () => {
					let parsed: any = {};
					try {
						parsed = JSON.parse(xhr.responseText);
					} catch {
						parsed = { error: 'Unexpected server response' };
					}
					resolve({ status: xhr.status, data: parsed });
				};

				xhr.onerror = () => reject(new Error('Network error while uploading PDF'));
				xhr.send(fd);
			});

			uploadProgress = 100;

			if (response.status >= 200 && response.status < 300 && response.data?.success) {
				const uploaded = response.data.report as UploadedReportRow;
				reportsList = [uploaded, ...reportsList];
				uploadSuccess = `Report "${uploaded.reportTitle}" uploaded and linked to ${selectedPatient.name}.`;
				addToast('Pathology report uploaded successfully!', 'success');

				// Reset form fields except patient context
				reportTitle = '';
				testName = '';
				remarks = '';
				selectedBookingId = '';
				setSelectedPdf(null);
				if (fileInputEl) fileInputEl.value = '';
			} else {
				const errMsg = response.data?.error || 'Failed to upload report.';
				uploadError = errMsg;
				addToast(errMsg, 'error');
			}
		} catch (err: any) {
			const errMsg = err?.message || 'Upload failed. Please try again.';
			uploadError = errMsg;
			addToast(errMsg, 'error');
		} finally {
			uploading = false;
		}
	}

	async function fetchReports() {
		loadingReports = true;
		try {
			const params = new URLSearchParams();
			if (reportQuery.trim()) params.set('q', reportQuery.trim());
			if (filterTestName.trim()) params.set('testName', filterTestName.trim());
			if (filterDateFrom) params.set('dateFrom', filterDateFrom);
			if (filterDateTo) params.set('dateTo', filterDateTo);

			const res = await fetch(`/api/admin/reports?${params.toString()}`);
			const payload = await res.json();
			if (res.ok && Array.isArray(payload.reports)) {
				reportsList = payload.reports;
			} else {
				addToast(payload.error || 'Could not load reports', 'error');
			}
		} catch {
			addToast('Network error loading reports', 'error');
		} finally {
			loadingReports = false;
		}
	}

	function resetReportFilters() {
		reportQuery = '';
		filterTestName = '';
		filterDateFrom = '';
		filterDateTo = '';
		fetchReports();
	}

	function openReportPreview(report: UploadedReportRow) {
		previewReport = report;
		previewModalOpen = true;
	}

	function requestDeleteReport(report: UploadedReportRow) {
		deleteTarget = report;
		deleteConfirmText = '';
		deleteModalOpen = true;
	}

	async function confirmDeleteReport() {
		if (!deleteTarget) return;
		if (deleteConfirmText.trim() !== 'DELETE') {
			addToast('Type DELETE to confirm this irreversible action.', 'error');
			return;
		}
		deleting = true;
		try {
			const res = await fetch(`/api/admin/reports/${encodeURIComponent(deleteTarget.id)}`, {
				method: 'DELETE'
			});
			const payload = await res.json();
			if (!res.ok || !payload.success) {
				addToast(payload.error || 'Failed to delete report', 'error');
				return;
			}

			reportsList = reportsList.filter((r) => r.id !== deleteTarget?.id);
			addToast('Report deleted from database and storage.', 'success');
			deleteModalOpen = false;
			deleteTarget = null;
			deleteConfirmText = '';
		} catch {
			addToast('Network error while deleting report', 'error');
		} finally {
			deleting = false;
		}
	}
</script>

<svelte:head>
	<title>Upload Reports | Admin</title>
</svelte:head>

<div class="space-y-6">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
		<div>
			<h2 class="text-xl font-bold tracking-tight text-slate-900">
				Upload &amp; Manage Pathology Reports
			</h2>
			<p class="text-xs text-slate-500 mt-1">
				Securely upload PDF diagnostic reports to registered patient accounts and manage existing reports.
			</p>
		</div>
		<div class="flex items-center gap-2">
			<span class="px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
				{reportsList.length} Uploaded Report{reportsList.length === 1 ? '' : 's'}
			</span>
		</div>
	</div>

	{#if !data.dbAvailable}
		<div class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 flex items-start gap-2.5">
			<AlertCircle class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
			<span>
				Database connection unavailable. Report upload and patient lookup require an active PostgreSQL connection.
			</span>
		</div>
	{/if}

	<!-- Upload Reports Section -->
	<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
		<!-- Left: Patient Search & Selection -->
		<div class="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
			<div class="flex items-center justify-between">
				<div>
					<h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
						<User class="w-4 h-4 text-red-600" />
						1. Select Existing Patient
					</h3>
					<p class="text-[11px] text-slate-500 mt-0.5">
						Search by name, mobile, email, or patient UUID
					</p>
				</div>
				{#if selectedPatient}
					<button
						type="button"
						onclick={clearSelectedPatient}
						class="text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer"
					>
						Change
					</button>
				{/if}
			</div>

			{#if selectedPatient}
				<!-- Auto-populated Patient Details -->
				<div class="rounded-xl border-2 border-emerald-200 bg-emerald-50/50 p-4 space-y-2.5 text-xs">
					<div class="flex items-center justify-between gap-2">
						<span class="font-bold text-slate-900 text-sm">{selectedPatient.name}</span>
						<Badge variant="success" text="Selected" />
					</div>
					<div class="space-y-1.5 text-slate-600">
						<div class="flex items-center gap-2">
							<Mail class="w-3.5 h-3.5 text-slate-400 shrink-0" />
							<span class="truncate">{selectedPatient.email}</span>
						</div>
						<div class="flex items-center gap-2">
							<Phone class="w-3.5 h-3.5 text-slate-400 shrink-0" />
							<span>{selectedPatient.phone || 'No phone registered'}</span>
						</div>
						<div class="pt-1 border-t border-emerald-200/70">
							<span class="text-[10px] uppercase tracking-wider text-slate-400 block">Patient ID</span>
							<span class="font-mono text-[11px] text-slate-800 break-all">{selectedPatient.id}</span>
						</div>
					</div>
				</div>

				<!-- Optional Booking Association -->
				<div>
					<label for="booking-select" class="block text-xs font-semibold text-slate-700 mb-1">
						Link to Lab Test Order <span class="text-slate-400 font-normal">(optional)</span>
					</label>
					{#if loadingPatientBookings}
						<p class="text-[11px] text-slate-400 py-2">Loading patient test orders...</p>
					{:else}
						<select
							id="booking-select"
							bind:value={selectedBookingId}
							onchange={handleBookingSelectionChange}
							class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
						>
							<option value="">Standalone Report (No specific order)</option>
							{#each patientBookings as bk}
								<option value={bk.id}>
									{bk.collectionDate} • {bk.tests.map((t) => t.name).join(', ') || 'Lab Order'} ({bk.status})
								</option>
							{/each}
						</select>
					{/if}
				</div>
			{:else}
				<!-- Search Input -->
				<div class="relative">
					<Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
					<input
						type="text"
						bind:value={patientSearch}
						oninput={handlePatientSearchInput}
						placeholder="Search name, mobile, email, or patient ID..."
						aria-label="Search registered patients"
						class="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
					/>
				</div>

				<!-- Results List -->
				<div class="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-72 overflow-y-auto">
					{#if searchingPatients}
						<div class="p-4 text-center text-xs text-slate-400">Searching patients...</div>
					{:else if patients.length === 0}
						<div class="p-6 text-center text-xs text-slate-400">
							No matching registered patients found.
						</div>
					{:else}
						{#each patients as patient}
							<button
								type="button"
								onclick={() => selectPatient(patient)}
								class="w-full text-left p-3 hover:bg-red-50/60 transition-colors cursor-pointer flex items-start justify-between gap-2"
							>
								<div class="min-w-0">
									<p class="text-xs font-bold text-slate-900 truncate">{patient.name}</p>
									<p class="text-[11px] text-slate-500 truncate">{patient.email}</p>
									<p class="text-[10px] text-slate-400 font-mono mt-0.5">
										{patient.phone || 'No phone'} • ID: {patient.id.slice(0, 8)}...
									</p>
								</div>
								<span class="px-2 py-1 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold shrink-0">
									Select
								</span>
							</button>
						{/each}
					{/if}
				</div>
			{/if}
		</div>

		<!-- Right: Report Details & PDF Upload Form -->
		<div class="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
			<div>
				<h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
					<FileUp class="w-4 h-4 text-red-600" />
					2. Report Details &amp; PDF Upload
				</h3>
				<p class="text-[11px] text-slate-500 mt-0.5">
					PDF files up to 10 MB only. Files are stored privately and never exposed publicly.
				</p>
			</div>

			{#if uploadError}
				<div class="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-start gap-2">
					<AlertCircle class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
					<span>{uploadError}</span>
				</div>
			{/if}

			{#if uploadSuccess}
				<div class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-start gap-2">
					<CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
					<span>{uploadSuccess}</span>
				</div>
			{/if}

			<form onsubmit={handleUploadSubmit} class="space-y-4 text-xs">
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
					<div>
						<label for="report-title" class="block font-semibold text-slate-700 mb-1">
							Report Title / Name <span class="text-red-500">*</span>
						</label>
						<input
							id="report-title"
							type="text"
							required
							maxlength="160"
							bind:value={reportTitle}
							placeholder="e.g. Complete Blood Count (CBC) Report"
							class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
						/>
					</div>

					<div>
						<label for="test-name" class="block font-semibold text-slate-700 mb-1">
							Test Name <span class="text-red-500">*</span>
						</label>
						<input
							id="test-name"
							type="text"
							required
							maxlength="120"
							list="pathology-test-suggestions"
							bind:value={testName}
							placeholder="e.g. Complete Blood Count (CBC)"
							class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
						/>
						<datalist id="pathology-test-suggestions">
							{#each data.testNames ?? [] as tName}
								<option value={tName}></option>
							{/each}
						</datalist>
					</div>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
					<div>
						<label for="report-date" class="block font-semibold text-slate-700 mb-1">
							Report Date <span class="text-red-500">*</span>
						</label>
						<input
							id="report-date"
							type="date"
							required
							max={todayIso()}
							bind:value={reportDate}
							class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
						/>
					</div>

					<div>
						<label for="report-remarks" class="block font-semibold text-slate-700 mb-1">
							Remarks <span class="text-slate-400 font-normal">(optional)</span>
						</label>
						<input
							id="report-remarks"
							type="text"
							maxlength="1000"
							bind:value={remarks}
							placeholder="e.g. Normal reference values, verified by MD"
							class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
						/>
					</div>
				</div>

				<!-- PDF Dropzone -->
				<div>
					<label for="pdf-file-input" class="block font-semibold text-slate-700 mb-1">
						PDF Report File <span class="text-red-500">*</span>
					</label>
					<div
						ondragover={(e) => e.preventDefault()}
						ondrop={handleDrop}
						role="region"
						aria-label="PDF file upload dropzone"
						class="rounded-xl border-2 border-dashed border-slate-300 hover:border-red-400 bg-slate-50/70 p-4 text-center transition-colors"
					>
						<input
							id="pdf-file-input"
							bind:this={fileInputEl}
							type="file"
							accept="application/pdf,.pdf"
							onchange={handleFileInputChange}
							class="hidden"
						/>
						{#if selectedFile}
							<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
								<div class="flex items-center gap-3 min-w-0">
									<div class="w-9 h-9 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
										<FileText class="w-4 h-4" />
									</div>
									<div class="min-w-0">
										<p class="font-bold text-slate-900 truncate">{selectedFile.name}</p>
										<p class="text-[11px] text-slate-500">
											{formatFileSize(selectedFile.size)} • Ready to upload
										</p>
									</div>
								</div>
								<div class="flex items-center gap-2 shrink-0">
									{#if localPreviewUrl}
										<button
											type="button"
											onclick={() => (localPreviewModalOpen = true)}
											class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
										>
											<Eye class="w-3.5 h-3.5" />
											Preview PDF
										</button>
									{/if}
									<button
										type="button"
										onclick={() => {
											setSelectedPdf(null);
											if (fileInputEl) fileInputEl.value = '';
										}}
										class="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 cursor-pointer"
										aria-label="Remove selected file"
									>
										<X class="w-3.5 h-3.5" />
									</button>
								</div>
							</div>
						{:else}
							<div class="space-y-2 py-2">
								<Upload class="w-6 h-6 text-red-500 mx-auto" />
								<p class="text-xs text-slate-600">
									Drag &amp; drop a PDF report here, or
									<button
										type="button"
										onclick={() => fileInputEl?.click()}
										class="text-red-600 font-bold hover:underline cursor-pointer"
									>
										browse files
									</button>
								</p>
								<p class="text-[10px] text-slate-400">Accepted: .pdf (application/pdf) • Max 10 MB</p>
							</div>
						{/if}
					</div>
				</div>

				<!-- Upload Progress Bar -->
				{#if uploading}
					<div class="space-y-1.5">
						<div class="flex items-center justify-between text-[11px] font-semibold text-slate-700">
							<span>Uploading &amp; verifying PDF report...</span>
							<span>{uploadProgress}%</span>
						</div>
						<div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
							<div
								class="h-full bg-red-600 transition-all duration-150"
								style="width: {uploadProgress}%"
							></div>
						</div>
					</div>
				{/if}

				<div class="pt-2 flex justify-end gap-2 border-t border-slate-100">
					<Button
						type="submit"
						variant="primary"
						size="md"
						loading={uploading}
						disabled={!selectedPatient || !selectedFile || uploading}
					>
						<FileUp class="w-4 h-4" />
						{uploading ? `Uploading (${uploadProgress}%)` : 'Upload Report to Patient Account'}
					</Button>
				</div>
			</form>
		</div>
	</div>

	<!-- Admin Report Management Table -->
	<div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
		<div class="p-4 sm:p-5 border-b border-slate-100 space-y-4">
			<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
				<div>
					<h3 class="text-sm font-bold text-slate-900">Uploaded Pathology Reports</h3>
					<p class="text-xs text-slate-500">
						Search by patient name or ID, filter by test name and report date, preview, or delete.
					</p>
				</div>
				<button
					type="button"
					onclick={fetchReports}
					class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer self-start sm:self-auto"
				>
					<RefreshCw class="w-3.5 h-3.5" />
					Refresh
				</button>
			</div>

			<!-- Search & Filters -->
			<form
				onsubmit={(e) => {
					e.preventDefault();
					fetchReports();
				}}
				class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs"
			>
				<div class="relative lg:col-span-2">
					<Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
					<input
						type="text"
						bind:value={reportQuery}
						placeholder="Search patient name, ID, email, or report title..."
						class="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
					/>
				</div>

				<div class="relative">
					<Filter class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
					<input
						type="text"
						bind:value={filterTestName}
						list="pathology-test-suggestions"
						placeholder="Filter by test name..."
						class="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
					/>
				</div>

				<div class="flex items-center gap-1.5">
					<Calendar class="w-3.5 h-3.5 text-slate-400 shrink-0" />
					<input
						type="date"
						bind:value={filterDateFrom}
						aria-label="Filter from date"
						class="w-full px-2 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
					/>
				</div>

				<div class="flex items-center gap-1.5">
					<input
						type="date"
						bind:value={filterDateTo}
						aria-label="Filter to date"
						class="w-full px-2 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
					/>
					<button
						type="submit"
						class="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer shrink-0"
					>
						Apply
					</button>
					<button
						type="button"
						onclick={resetReportFilters}
						class="px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 font-medium cursor-pointer shrink-0"
					>
						Reset
					</button>
				</div>
			</form>
		</div>

		<div class="overflow-x-auto">
			<table class="w-full text-left text-xs">
				<thead class="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
					<tr>
						<th class="p-3.5">Report &amp; File</th>
						<th class="p-3.5">Test Name</th>
						<th class="p-3.5">Patient Details</th>
						<th class="p-3.5">Report Date</th>
						<th class="p-3.5">Remarks</th>
						<th class="p-3.5 text-right">Actions</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100 text-slate-700">
					{#if loadingReports}
						<tr>
							<td colspan="6" class="p-8 text-center text-slate-400">Loading reports...</td>
						</tr>
					{:else if reportsList.length === 0}
						<tr>
							<td colspan="6" class="p-8 text-center text-slate-400">
								No uploaded reports match the current filters.
							</td>
						</tr>
					{:else}
						{#each reportsList as rep}
							<tr class="hover:bg-slate-50/70 transition-colors">
								<td class="p-3.5">
									<span class="font-bold text-slate-900 block">
										{rep.reportTitle || rep.originalFileName || 'Pathology Report'}
									</span>
									<span class="text-[11px] text-slate-400 block mt-0.5">
										{rep.originalFileName || 'report.pdf'} • {formatFileSize(rep.fileSize)}
									</span>
								</td>
								<td class="p-3.5">
									<Badge variant="info" text={rep.testName || 'Diagnostic Test'} />
								</td>
								<td class="p-3.5">
									<span class="font-semibold text-slate-900 block">{rep.patientName}</span>
									<span class="text-[11px] text-slate-500 block">{rep.patientEmail}</span>
									<span class="text-[10px] font-mono text-slate-400 block">
										{rep.patientPhone || 'No phone'} • ID: {rep.userId?.slice(0, 8) ?? '—'}
									</span>
								</td>
								<td class="p-3.5 whitespace-nowrap">
									<span class="font-semibold text-slate-900 block">{rep.reportDate || '—'}</span>
									<span class="text-[10px] text-slate-400 block">
										Uploaded {formatDateTime(rep.uploadedAt)}
									</span>
								</td>
								<td class="p-3.5 max-w-xs">
									<span class="text-slate-600 line-clamp-2">
										{rep.remarks || rep.resultSummary || '—'}
									</span>
								</td>
								<td class="p-3.5 text-right whitespace-nowrap space-x-1.5">
									<button
										type="button"
										onclick={() => openReportPreview(rep)}
										class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
										title="Preview PDF"
									>
										<Eye class="w-3.5 h-3.5" />
										Preview
									</button>
									<a
										href="/api/reports/{rep.id}?download=1"
										class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-semibold"
										title="Download PDF"
									>
										<Download class="w-3.5 h-3.5" />
										Download
									</a>
									<button
										type="button"
										onclick={() => requestDeleteReport(rep)}
										class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 font-semibold cursor-pointer"
										title="Delete Report"
									>
										<Trash2 class="w-3.5 h-3.5" />
										Delete
									</button>
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</div>
</div>

<!-- Local PDF Preview Modal (Before Upload) -->
<Modal bind:open={localPreviewModalOpen} title="Selected PDF Preview (Before Upload)" size="xl">
	{#if localPreviewUrl && selectedFile}
		<div class="space-y-3">
			<div class="flex items-center justify-between text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
				<span class="font-semibold truncate">{selectedFile.name}</span>
				<span class="shrink-0">{formatFileSize(selectedFile.size)}</span>
			</div>
			<iframe
				src={localPreviewUrl}
				title="Selected PDF preview"
				class="w-full h-[65vh] rounded-xl border border-slate-200 bg-slate-100"
			></iframe>
		</div>
	{/if}
</Modal>

<!-- Uploaded Report Preview Modal -->
<Modal
	bind:open={previewModalOpen}
	title={previewReport?.reportTitle || 'Pathology Report Preview'}
	size="xl"
>
	{#if previewReport}
		<div class="space-y-3">
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-slate-50 px-3.5 py-2.5 rounded-lg border border-slate-200">
				<div>
					<span class="font-bold text-slate-900">{previewReport.patientName}</span>
					<span class="text-slate-500"> • {previewReport.testName} • {previewReport.reportDate}</span>
				</div>
				<div class="flex items-center gap-2">
					<a
						href="/api/reports/{previewReport.id}"
						target="_blank"
						rel="noopener noreferrer"
						class="px-3 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 font-semibold text-slate-700"
					>
						Open in New Tab
					</a>
					<a
						href="/api/reports/{previewReport.id}?download=1"
						class="px-3 py-1 rounded-md bg-red-600 hover:bg-red-700 font-semibold text-white inline-flex items-center gap-1"
					>
						<Download class="w-3.5 h-3.5" />
						Download PDF
					</a>
				</div>
			</div>
			<iframe
				src="/api/reports/{previewReport.id}"
				title="Pathology report PDF"
				class="w-full h-[65vh] rounded-xl border border-slate-200 bg-slate-100"
			></iframe>
		</div>
	{/if}
</Modal>

<!-- Delete Confirmation Modal -->
<Modal bind:open={deleteModalOpen} title="Confirm Report Deletion" size="sm">
	{#if deleteTarget}
		<div class="space-y-4 text-xs">
			<div class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-900 space-y-1">
				<p class="font-bold">This action permanently deletes the report and its PDF file.</p>
				<p class="text-[11px] text-rose-700">
					The patient will no longer see or be able to download this report from their dashboard.
				</p>
			</div>

			<div class="bg-slate-50 rounded-xl border border-slate-200 p-3.5 space-y-1.5">
				<div class="flex justify-between gap-2">
					<span class="text-slate-400">Report Title:</span>
					<span class="font-semibold text-slate-900 text-right">{deleteTarget.reportTitle}</span>
				</div>
				<div class="flex justify-between gap-2">
					<span class="text-slate-400">Test Name:</span>
					<span class="font-medium text-slate-800 text-right">{deleteTarget.testName}</span>
				</div>
				<div class="flex justify-between gap-2">
					<span class="text-slate-400">Patient:</span>
					<span class="font-medium text-slate-800 text-right">{deleteTarget.patientName}</span>
				</div>
				<div class="flex justify-between gap-2">
					<span class="text-slate-400">Report Date:</span>
					<span class="font-medium text-slate-800 text-right">{deleteTarget.reportDate}</span>
				</div>
			</div>

			<div>
				<label for="delete-confirm-text" class="block text-[11px] font-semibold text-slate-700 mb-1">
					Type <span class="font-mono">DELETE</span> to confirm
				</label>
				<input
					id="delete-confirm-text"
					type="text"
					bind:value={deleteConfirmText}
					autocomplete="off"
					placeholder="DELETE"
					class="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
				/>
			</div>

			<div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
				<Button
					variant="outline"
					size="sm"
					onclick={() => {
						deleteModalOpen = false;
						deleteTarget = null;
						deleteConfirmText = '';
					}}
					disabled={deleting}
				>
					Cancel
				</Button>
				<Button
					variant="danger"
					size="sm"
					loading={deleting}
					disabled={deleteConfirmText.trim() !== 'DELETE' || deleting}
					onclick={confirmDeleteReport}
				>
					<Trash2 class="w-3.5 h-3.5" />
					Confirm Delete
				</Button>
			</div>
		</div>
	{/if}
</Modal>
