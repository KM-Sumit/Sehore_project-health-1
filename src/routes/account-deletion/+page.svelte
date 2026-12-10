<script lang="ts">
	import {
		Trash2,
		Mail,
		Phone,
		MapPin,
		Clock,
		ShieldCheck,
		AlertTriangle,
		CheckCircle2,
		FileText
	} from 'lucide-svelte';

	const contactEmail = 'support@bloodlinepathology.in';
	const contactPhone = '+91 98765 43210 / 1800-123-BLOOD';
	const contactAddress =
		'Main Diagnostic Hub: Civil Lines Road, Near District Hospital, Sehore / Bhopal, Madhya Pradesh, India';
</script>

<svelte:head>
	<title>Account Deletion | Bloodline Pathology</title>
	<meta
		name="description"
		content="Request deletion of your Bloodline Pathology account and personal data. Learn what is deleted, what may be retained, and how to submit a request."
	/>
</svelte:head>

<!-- Header -->
<section class="bg-white border-b border-slate-200">
	<div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
		<div class="flex items-center gap-3">
			<div class="w-11 h-11 rounded-xl bg-red-600 flex items-center justify-center text-white">
				<Trash2 class="w-6 h-6" />
			</div>
			<div>
				<p class="text-xs font-semibold uppercase tracking-wide text-red-600">Account</p>
				<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
					Account Deletion
				</h1>
			</div>
		</div>
		<p class="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
			You can request deletion of your Bloodline Pathology account and the personal data associated
			with it. This page explains how to submit a request, what will be deleted, and what we may be
			required to keep.
		</p>
	</div>
</section>

<div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
	<!-- How to request -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">How to request deletion</h2>
		<p class="mt-2 text-sm text-slate-600 leading-relaxed">
			Send an email from the email address registered on your Bloodline Pathology account. This helps
			us verify that the request is really yours.
		</p>

		<div class="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 sm:p-5">
			<div class="flex items-start gap-3">
				<Mail class="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
				<div class="text-sm text-slate-700 leading-relaxed">
					<p class="font-semibold text-slate-900">Email your request to:</p>
					<a
						href="mailto:{contactEmail}?subject=Account%20Deletion%20Request"
						class="mt-1 inline-block font-bold text-red-600 hover:text-red-700 underline break-all"
					>
						{contactEmail}
					</a>
					<p class="mt-3 font-semibold text-slate-900">Subject:</p>
					<p>Account Deletion Request</p>
					<p class="mt-3 font-semibold text-slate-900">Please include:</p>
					<ul class="mt-1 space-y-1 list-disc pl-5">
						<li>Your full name</li>
						<li>The email address registered on your account</li>
						<li>The mobile number registered on your account (if any)</li>
						<li>Whether you want your entire account deleted or only specific data</li>
					</ul>
				</div>
			</div>
		</div>

		<div class="mt-5 grid gap-3 sm:grid-cols-2">
			<div class="rounded-lg border border-slate-200 p-4 text-sm text-slate-600">
				<div class="flex items-center gap-2 font-semibold text-slate-900">
					<Clock class="w-4 h-4 text-red-600" />
					Response time
				</div>
				<p class="mt-2 leading-relaxed">
					We acknowledge requests within 3 business days and complete verified deletions within 30
					days.
				</p>
			</div>
			<div class="rounded-lg border border-slate-200 p-4 text-sm text-slate-600">
				<div class="flex items-center gap-2 font-semibold text-slate-900">
					<ShieldCheck class="w-4 h-4 text-red-600" />
					Verification
				</div>
				<p class="mt-2 leading-relaxed">
					We may ask for reasonable proof of identity before deleting an account, to prevent someone
					else from deleting your data.
				</p>
			</div>
		</div>

		<p class="mt-5 text-sm text-slate-600 leading-relaxed">
			If you cannot email us, you may visit our laboratory reception in person with a government-issued
			photo ID and request deletion. Staff will help you submit the request.
		</p>
		<div class="mt-3 flex items-start gap-2 text-sm text-slate-600">
			<MapPin class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
			<span>{contactAddress}</span>
		</div>
		<div class="mt-2 flex items-start gap-2 text-sm text-slate-600">
			<Phone class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
			<span>{contactPhone}</span>
		</div>
	</section>

	<!-- What is deleted -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">What will be deleted</h2>
		<ul class="mt-3 space-y-2 text-sm text-slate-600 leading-relaxed">
			<li class="flex items-start gap-2">
				<CheckCircle2 class="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
				<span>Your account profile: name, email address, mobile number, profile picture and Google sign-in link.</span>
			</li>
			<li class="flex items-start gap-2">
				<CheckCircle2 class="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
				<span>Your active login sessions, so you are signed out from all devices.</span>
			</li>
			<li class="flex items-start gap-2">
				<CheckCircle2 class="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
				<span>Future appointments and test bookings associated with your account, which will be cancelled.</span>
			</li>
			<li class="flex items-start gap-2">
				<CheckCircle2 class="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
				<span>Other personal data that we are not legally required to retain.</span>
			</li>
		</ul>
		<p class="mt-4 text-sm text-slate-600 leading-relaxed">
			<strong class="text-slate-800">Before you delete your account,</strong> download any diagnostic
			reports you want to keep from your dashboard. Once your account is deleted, you will lose access
			to those reports through the website and app.
		</p>
	</section>

	<!-- What may be retained -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<div class="flex items-center gap-2 mb-3">
			<FileText class="w-5 h-5 text-red-600 shrink-0" />
			<h2 class="text-lg font-bold text-slate-900">What we may need to keep</h2>
		</div>
		<p class="text-sm text-slate-600 leading-relaxed">
			Some records must be retained for legal, tax, medical-record or dispute-resolution purposes even
			after your account is deleted. This may include:
		</p>
		<ul class="mt-3 space-y-2 list-disc pl-5 text-sm text-slate-600 leading-relaxed">
			<li>Invoices, payment records and transaction identifiers required for tax and accounting.</li>
			<li>Diagnostic reports and related laboratory records that applicable medical-record rules require us to keep.</li>
			<li>Records needed to respond to a legal claim, investigation or regulatory request.</li>
		</ul>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			Retained records are kept in a restricted, access-controlled archive, are not used for marketing,
			and are deleted when the required retention period ends.
		</p>
	</section>

	<!-- Partial deletion -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">Delete only some data</h2>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			If you do not want to delete your whole account, you can ask us to delete specific personal data,
			such as your phone number or profile picture, or to correct inaccurate information. Email us with
			the details and we will review the request. Some data may be needed to keep your account working
			or to meet legal obligations.
		</p>
	</section>

	<!-- Important -->
	<section class="rounded-xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
		<div class="flex items-start gap-3">
			<AlertTriangle class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
			<div class="text-sm text-amber-900 leading-relaxed">
				<h2 class="text-base font-bold">Important</h2>
				<ul class="mt-2 space-y-1 list-disc pl-5">
					<li>Account deletion is permanent. You will need to create a new account to book again.</li>
					<li>Deleting your account does not automatically cancel a payment dispute or refund request that is already in progress.</li>
					<li>We will never ask for your password, OTP, card number, CVV or UPI PIN by email. Do not share these with anyone.</li>
				</ul>
			</div>
		</div>
	</section>

	<!-- Contact -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">Questions?</h2>
		<p class="mt-2 text-sm text-slate-600 leading-relaxed">
			For help with a deletion request or any privacy question, contact us:
		</p>
		<ul class="mt-4 space-y-3 text-sm text-slate-600">
			<li class="flex items-start gap-2">
				<Mail class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
				<a href="mailto:{contactEmail}" class="font-medium text-slate-800 hover:text-red-600">
					{contactEmail}
				</a>
			</li>
			<li class="flex items-start gap-2">
				<Phone class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
				<span>{contactPhone}</span>
			</li>
			<li class="flex items-start gap-2">
				<MapPin class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
				<span>{contactAddress}</span>
			</li>
		</ul>
		<p class="mt-4 text-sm text-slate-600 leading-relaxed">
			You can also read our
			<a href="/privacy" class="font-semibold text-red-600 hover:text-red-700 underline">
				Privacy Policy
			</a>
			to learn how we handle personal and health information.
		</p>
	</section>

	<p class="text-center text-xs text-slate-400 pt-2">
		&copy; {new Date().getFullYear()} Bloodline Pathology Diagnostic Laboratories. All rights reserved.
	</p>
</div>
