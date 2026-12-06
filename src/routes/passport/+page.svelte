<script lang="ts">
	/**
	 * Learning passport page showing missions, stamp progress, and personal QR code.
	 */
	import type { PageData } from './$types';

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	/* -------------------------------------------------------------------------- */
	/* State                                                                      */
	/* -------------------------------------------------------------------------- */

	let showQrCode = $state(false);

	/* -------------------------------------------------------------------------- */
	/* Helpers                                                                    */
	/* -------------------------------------------------------------------------- */

	/**
	 * Formats an ISO date string for display.
	 */
	function formatEarnedDate(value: string | null): string {
		if (!value) {
			return '';
		}

		const date = new Date(value);
		if (Number.isNaN(date.getTime())) {
			return value;
		}

		return date.toLocaleDateString('en-MY', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	}

	/**
	 * Opens the personal passport QR code dialog.
	 */
	function openQrCode(): void {
		showQrCode = true;
	}

	/**
	 * Closes the personal passport QR code dialog.
	 */
	function closeQrCode(): void {
		showQrCode = false;
	}

	/**
	 * Closes the QR dialog when the Escape key is pressed.
	 */
	function handleQrDialogKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape') {
			closeQrCode();
		}
	}

	/**
	 * Closes the QR dialog when the backdrop is clicked.
	 */
	function handleQrBackdropClick(event: MouseEvent): void {
		if (event.target === event.currentTarget) {
			closeQrCode();
		}
	}
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | Learning Passport</title>
</svelte:head>

<section class="passport-page" aria-labelledby="passport-title">
	<h1 id="passport-title">Learning Passport</h1>
	<p class="passport-page__intro">
		Complete community missions and collect digital stamps in your passport.
	</p>

	{#if !data.hasPersonalPassport}
		<div class="passport-notice" role="status">
			<h2 class="passport-notice__title">No personal passport for this account</h2>
			<p class="passport-notice__text">
				Personal learning passports are available for user and steward accounts. NGO and admin
				accounts do not have a personal passport.
			</p>
		</div>
	{:else if data.passport}
		<!-- QR code ------------------------------------------------------------ -->
		<section class="passport-card" aria-labelledby="passport-qr-title">
			<h2 id="passport-qr-title">Your passport QR code</h2>
			<p class="passport-card__text">
				Show this QR code to a steward after you complete a mission. The steward can scan it to open
				the website and award your stamp. If scanning does not work, show your passport token instead.
			</p>

			<button type="button" class="passport-qr-button" onclick={openQrCode}>
				<svg class="passport-qr-button__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
					<path
						fill="currentColor"
						d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm10 0h2v2h-2v-2zm-2-2h2v2h-2v-2zm4 0h2v2h-2v-2zm2 2h2v2h-2v-2zm-4 2h2v2h-2v-2zm2 2h2v2h-2v-2zm-2 2h2v2h-2v-2zm4 0h2v2h-2v-2z"
					/>
				</svg>
				<span>Show my QR code</span>
			</button>

			{#if showQrCode && data.passportQrDataUrl}
				<div
					class="passport-qr-modal"
					role="dialog"
					aria-modal="true"
					aria-labelledby="personal-passport-qr-title"
					tabindex="-1"
					onkeydown={handleQrDialogKeydown}
					onclick={handleQrBackdropClick}
				>
					<div class="passport-qr-modal__panel">
						<div class="passport-qr-modal__header">
							<h3 id="personal-passport-qr-title" class="passport-qr-modal__title">Personal passport QR code</h3>
							<button type="button" class="passport-qr-modal__close" onclick={closeQrCode} aria-label="Close QR code dialog">
								×
							</button>
						</div>
						<p class="passport-qr-modal__text">A steward can scan this code to open the website and award your stamp.</p>
						<img
							class="passport-qr__image"
							src={data.passportQrDataUrl}
							alt="Personal passport QR code for awarding your mission stamp"
							width="220"
							height="220"
						/>
						<p class="passport-qr__hint">This QR code is unique to your account.</p>
					</div>
				</div>
			{/if}

			<div class="passport-token">
				<p class="passport-token__label">Passport token (backup)</p>
				<p class="passport-token__value">{data.passport.qrToken}</p>
			</div>
		</section>

		<!-- Progress ----------------------------------------------------------- -->
		<section class="passport-card" aria-labelledby="passport-progress-title">
			<h2 id="passport-progress-title">Your progress</h2>
			<p class="passport-progress">
				<span class="passport-progress__count">{data.passport.earnedCount}</span>
				<span class="passport-progress__label">
					of {data.passport.totalCount} stamps earned
				</span>
			</p>
		</section>

		<!-- Missions ----------------------------------------------------------- -->
		<section class="passport-missions" aria-labelledby="missions-title">
			<h2 id="missions-title">Missions</h2>

			{#if data.passport.missions.length === 0}
				<p class="passport-empty">No missions are available yet. Please check back later.</p>
			{:else}
				<ul class="mission-list">
					{#each data.passport.missions as mission (mission.id)}
						<li class="mission-card" class:mission-card--earned={mission.isEarned}>
							<div class="mission-card__header">
								<p class="mission-card__community">{mission.communityName}</p>
								<p class="mission-card__type">{mission.missionType}</p>
								<p class="mission-card__status">
									{mission.isEarned ? 'Stamp earned' : 'Not earned yet'}
								</p>
							</div>

							<h3 class="mission-card__title">{mission.title}</h3>
							<p class="mission-card__description">{mission.description}</p>

							<dl class="mission-card__details">
								<div>
									<dt>Type</dt>
									<dd>{mission.missionType}</dd>
								</div>
								<div>
									<dt>How to complete</dt>
									<dd>{mission.completionCriteria}</dd>
								</div>
								<div>
									<dt>Stamp</dt>
									<dd>{mission.stampLabel}</dd>
								</div>
							</dl>

							{#if mission.isEarned}
								<p class="mission-card__earned-date">
									Earned on {formatEarnedDate(mission.earnedAt)}
								</p>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/if}
</section>

<style>
	.passport-page { display: grid; gap: 1.5rem; }
	.passport-page__intro { margin: 0; color: var(--color-muted); max-width: 42rem; }
	.passport-card, .passport-notice, .mission-card { background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1.25rem; }
	.passport-card__text, .passport-notice__text { color: var(--color-muted); }
	.passport-qr-button { margin-top: 1rem; display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.passport-qr-button:hover { background: var(--color-accent); }
	.passport-qr-button__icon { width: 1.25rem; height: 1.25rem; flex: 0 0 auto; }
	.passport-qr-modal { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.45); display: flex; align-items: center; justify-content: center; padding: 1rem; z-index: 50; }
	.passport-qr-modal__panel { width: min(100%, 28rem); background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1.25rem; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.18); display: grid; justify-items: center; gap: 0.75rem; text-align: center; }
	.passport-qr-modal__header { width: 100%; display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
	.passport-qr-modal__title { margin: 0; font-size: 1.25rem; text-align: left; }
	.passport-qr-modal__text { margin: 0; color: var(--color-muted); text-align: left; width: 100%; }
	.passport-qr-modal__close { border: 0; background: transparent; color: var(--color-muted); font: inherit; font-size: 1.5rem; line-height: 1; cursor: pointer; padding: 0.25rem; }
	.passport-qr-modal__close:hover { color: var(--color-text); }
	.passport-qr__image { display: block; width: 220px; max-width: 100%; height: auto; background: #fff; border: 1px solid var(--color-border); border-radius: 0.5rem; }
	.passport-qr__hint { margin: 0; font-size: 0.9rem; color: var(--color-muted); }
	.passport-token { margin-top: 1rem; padding: 1rem; border: 1px dashed var(--color-border); border-radius: 0.5rem; background: #fbfaf7; }
	.passport-token__label { margin: 0 0 0.25rem; font-size: 0.9rem; font-weight: 600; color: var(--color-muted); }
	.passport-token__value { margin: 0; font-family: Consolas, 'Courier New', monospace; word-break: break-all; }
	.passport-progress { margin: 0; display: flex; align-items: baseline; gap: 0.5rem; }
	.passport-progress__count { font-size: 2rem; font-weight: 700; color: var(--color-accent-strong); }
	.passport-progress__label { color: var(--color-muted); }
	.passport-empty { color: var(--color-muted); }
	.mission-list { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: 1rem; }
	.mission-card__header { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
	.mission-card__community { margin: 0; font-size: 0.9rem; font-weight: 600; color: var(--color-accent-strong); }
	.mission-card__type { margin: 0; font-size: 0.9rem; font-weight: 600; color: var(--color-muted); text-transform: capitalize; }
	.mission-card__status { margin: 0; font-size: 0.9rem; font-weight: 600; color: var(--color-muted); }
	.mission-card--earned .mission-card__status { color: #166534; }
	.mission-card__title { margin: 0.5rem 0; }
	.mission-card__description { margin: 0; color: var(--color-muted); }
	.mission-card__details { margin: 1rem 0 0; display: grid; gap: 0.75rem; }
	.mission-card__details dt { font-weight: 600; }
	.mission-card__details dd { margin: 0.25rem 0 0; }
	.mission-card__earned-date { margin: 1rem 0 0; font-weight: 600; color: #166534; }
</style>
