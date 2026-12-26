import { describe, expect, it } from 'vitest';
import {
  buildLeadUpdateFields,
  buildProjectEnquiryPrefill,
  buildPropertyPatchUpdate,
  buyerEnquirySchema,
  didLeadStatusChange,
  leadUpdateSchema,
  mergeLockedPropertyFilters,
  normalizeAmenities,
  nriEnquirySchema,
  parseSearchParams,
  projectUpsertSchema,
  propertyUpsertSchema,
  resolveBlogPublishedAt,
  resolveLeadSideEffects,
  sellerEnquirySchema,
  siteVisitSchema,
  siteVisitUpdateSchema,
  validateImageFile,
} from '@/lib/validation/schemas';

describe('Lead validation schemas', () => {
  it('accepts valid buyer enquiry with consent', () => {
    const res = buyerEnquirySchema.safeParse({
      lead_type: 'buyer',
      full_name: 'Aarav Mehta',
      phone: '+91 98200 12345',
      preferred_locality: 'Mulund',
      budget_max: '25000000',
      consent: 'on',
    });
    expect(res.success).toBe(true);
  });

  it('rejects buyer enquiry without consent', () => {
    const res = buyerEnquirySchema.safeParse({
      lead_type: 'buyer',
      full_name: 'Aarav Mehta',
      phone: '+91 98200 12345',
      consent: false,
    });
    expect(res.success).toBe(false);
  });

  it('requires email, locality, and type for seller enquiry', () => {
    const bad = sellerEnquirySchema.safeParse({
      lead_type: 'seller',
      full_name: 'Priya Shah',
      phone: '9820012345',
      consent: true,
    });
    expect(bad.success).toBe(false);

    const ok = sellerEnquirySchema.safeParse({
      lead_type: 'seller',
      full_name: 'Priya Shah',
      phone: '+91 98200 12345',
      email: 'priya@example.com',
      preferred_locality: 'Thane',
      property_type: 'Residential — Resale',
      consent: true,
    });
    expect(ok.success).toBe(true);
  });

  it('requires country of residence for NRI enquiry', () => {
    const res = nriEnquirySchema.safeParse({
      lead_type: 'nri',
      full_name: 'Rohan Desai',
      country_of_residence: 'UAE',
      phone: '+971 50 123 4567',
      email: 'rohan@example.com',
      consent: true,
    });
    expect(res.success).toBe(true);
  });

  it('validates site visit date format and UUID', () => {
    const res = siteVisitSchema.safeParse({
      lead_type: 'site_visit',
      full_name: 'Neha Kulkarni',
      phone: '9819000000',
      property_id: '11111111-1111-4111-8111-111111111111',
      requested_date: '2026-12-30',
      requested_time: '10:00 AM – 12:00 PM',
      consent: true,
    });
    expect(res.success).toBe(true);
  });
});

describe('Property search & upload validation', () => {
  it('parses valid URL query parameters', () => {
    const params = new URLSearchParams('locality=thane&bedrooms=2&min_price=15000000&sort=price_asc&page=2');
    const res = parseSearchParams(params);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.locality).toBe('thane');
      expect(res.data.bedrooms).toBe(2);
      expect(res.data.min_price).toBe(15000000);
      expect(res.data.page).toBe(2);
    }
  });

  it('requires price when visibility is exact', () => {
    const res = propertyUpsertSchema.safeParse({
      title: '2 BHK Apartment in Mulund',
      property_category: 'residential',
      listing_type: 'resale',
      locality_id: '11111111-1111-4111-8111-111111111111',
      price_visibility: 'exact',
    });
    expect(res.success).toBe(false);
  });

  it('validates image MIME type and max file size', () => {
    expect(validateImageFile({ name: 'flat.webp', type: 'image/webp', size: 200_000 })).toBeNull();
    expect(validateImageFile({ name: 'evil.svg', type: 'image/svg+xml', size: 1000 })).not.toBeNull();
    expect(validateImageFile({ name: 'huge.jpg', type: 'image/jpeg', size: 9 * 1024 * 1024 })).not.toBeNull();
  });

  it('accepts empty or allowlisted video_url and rejects non-allowlisted URLs', () => {
    const baseProperty = {
      title: '3 BHK Lake-View Apartment in Thane',
      property_category: 'residential' as const,
      listing_type: 'resale' as const,
      locality_id: '11111111-1111-4111-8111-111111111111',
      price_visibility: 'contact_for_price' as const,
    };

    const blank = propertyUpsertSchema.safeParse({ ...baseProperty, video_url: '   ' });
    expect(blank.success).toBe(true);
    if (blank.success) {
      expect(blank.data.video_url).toBeUndefined();
    }

    const ytUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const valid = propertyUpsertSchema.safeParse({ ...baseProperty, video_url: ytUrl });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.video_url).toBe(ytUrl);
    }

    for (const badUrl of [
      'https://evil.com/embed',
      'javascript:alert(1)',
      'http://youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ',
    ]) {
      const rejected = propertyUpsertSchema.safeParse({ ...baseProperty, video_url: badUrl });
      expect(rejected.success, `Expected video_url rejection for: ${badUrl}`).toBe(false);
    }
  });

  it('accepts full edit payload and rejects invalid floor_number or built_up_area bounds', () => {
    const validEdit = propertyUpsertSchema.safeParse({
      title: '2 BHK Corner Residence in Mulund East',
      property_category: 'residential',
      listing_type: 'resale',
      locality_id: '11111111-1111-4111-8111-111111111111',
      price_visibility: 'exact',
      price: 24500000,
      availability_status: 'under_offer',
      address: 'Sane Guruji Nagar, Mulund East',
      address_public: true,
      bedrooms: 2,
      bathrooms: 2,
      balconies: 1,
      carpet_area: 680,
      built_up_area: 840,
      floor_number: 12,
      total_floors: 24,
      parking: '1 Covered Stilt',
      video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });
    expect(validEdit.success).toBe(true);
    if (validEdit.success) {
      expect(validEdit.data.availability_status).toBe('under_offer');
      expect(validEdit.data.address_public).toBe(true);
      expect(validEdit.data.bathrooms).toBe(2);
      expect(validEdit.data.balconies).toBe(1);
      expect(validEdit.data.built_up_area).toBe(840);
      expect(validEdit.data.floor_number).toBe(12);
      expect(validEdit.data.total_floors).toBe(24);
      expect(validEdit.data.parking).toBe('1 Covered Stilt');
      expect(validEdit.data.video_url).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    }

    const equalBounds = propertyUpsertSchema.safeParse({
      title: '2 BHK Equal Bounds Listing in Powai',
      property_category: 'residential',
      listing_type: 'ready_to_move',
      locality_id: '11111111-1111-4111-8111-111111111111',
      price_visibility: 'contact_for_price',
      carpet_area: 700,
      built_up_area: 700,
      floor_number: 10,
      total_floors: 10,
    });
    expect(equalBounds.success).toBe(true);

    const floorTooHigh = propertyUpsertSchema.safeParse({
      title: 'Invalid Floor Listing in Chembur',
      property_category: 'residential',
      listing_type: 'resale',
      locality_id: '11111111-1111-4111-8111-111111111111',
      price_visibility: 'contact_for_price',
      floor_number: 25,
      total_floors: 24,
    });
    expect(floorTooHigh.success).toBe(false);
    if (!floorTooHigh.success) {
      expect(floorTooHigh.error.issues[0]?.path).toEqual(['floor_number']);
    }

    const builtUpTooSmall = propertyUpsertSchema.safeParse({
      title: 'Invalid Area Listing in Thane',
      property_category: 'residential',
      listing_type: 'resale',
      locality_id: '11111111-1111-4111-8111-111111111111',
      price_visibility: 'contact_for_price',
      carpet_area: 800,
      built_up_area: 700,
    });
    expect(builtUpTooSmall.success).toBe(false);
    if (!builtUpTooSmall.success) {
      expect(builtUpTooSmall.error.issues[0]?.path).toEqual(['built_up_area']);
    }
  });
});

describe('buildPropertyPatchUpdate', () => {
  const baseBody = {
    title: '2 BHK Resale Flat in Mulund East',
    locality_id: '11111111-1111-4111-8111-111111111111',
    property_category: 'residential',
    listing_type: 'resale',
    publication_status: 'published',
    availability_status: 'under_offer',
    price_visibility: 'contact_for_price',
    address_public: false,
    rera_verified: false,
    featured: false,
    description: 'Updated description',
  };

  it('omits absent non-form fields while setting cleared form-owned optional fields to null', () => {
    const parsed = propertyUpsertSchema.safeParse(baseBody);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const update = buildPropertyPatchUpdate(
      baseBody,
      parsed.data,
      { published_at: '2026-01-15T10:00:00.000Z' },
      '2026-12-24T00:00:00.000Z',
    );

    // Non-form fields omitted from rawBody MUST NOT be present on update object
    for (const key of [
      'construction_status',
      'possession_date',
      'builder_id',
      'connectivity_details',
      'canonical_url',
      'robots_index',
      'slug',
    ]) {
      expect(Object.prototype.hasOwnProperty.call(update, key), `Unexpected key: ${key}`).toBe(
        false,
      );
    }

    // Form-owned optional fields omitted when cleared in the form MUST be null
    for (const key of [
      'address',
      'price',
      'bedrooms',
      'bathrooms',
      'balconies',
      'carpet_area',
      'built_up_area',
      'floor_number',
      'total_floors',
      'parking',
      'furnishing_status',
      'possession_status',
      'rera_number',
      'video_url',
      'seo_title',
      'seo_description',
    ]) {
      expect(Object.prototype.hasOwnProperty.call(update, key), `Missing key: ${key}`).toBe(true);
      expect(update[key as keyof typeof update], `Expected ${key} to be null`).toBeNull();
    }

    expect(update.availability_status).toBe('under_offer');
    expect(update.published_at).toBe('2026-01-15T10:00:00.000Z');
  });

  it('includes explicitly supplied non-form fields including robots_index: false and clearing builder_id', () => {
    const rawBodyWithValues = {
      ...baseBody,
      construction_status: 'Superstructure complete',
      possession_date: '2027-06-30',
      builder_id: undefined,
      connectivity_details: '5 min from Monorail',
      canonical_url: 'https://estatehomerealtor.in/property/mulund-2bhk/',
      robots_index: false,
      slug: 'mulund-2bhk',
    };
    const parsedWithValues = propertyUpsertSchema.safeParse(rawBodyWithValues);
    expect(parsedWithValues.success).toBe(true);
    if (!parsedWithValues.success) return;

    const updateValues = buildPropertyPatchUpdate(
      rawBodyWithValues,
      parsedWithValues.data,
      { published_at: null },
      '2026-12-24T00:00:00.000Z',
    );

    expect(updateValues.construction_status).toBe('Superstructure complete');
    expect(updateValues.possession_date).toBe('2027-06-30');
    expect(Object.prototype.hasOwnProperty.call(updateValues, 'builder_id')).toBe(true);
    expect(updateValues.builder_id).toBeNull();
    expect(updateValues.connectivity_details).toBe('5 min from Monorail');
    expect(updateValues.canonical_url).toBe('https://estatehomerealtor.in/property/mulund-2bhk/');
    expect(updateValues.robots_index).toBe(false);
    expect(updateValues.slug).toBe('mulund-2bhk');

    const rawBodyClearBuilder = {
      ...baseBody,
      builder_id: '',
      possession_date: '',
      canonical_url: '',
      construction_status: '   ',
      connectivity_details: '',
    };
    const parsedClear = propertyUpsertSchema.safeParse(rawBodyClearBuilder);
    expect(parsedClear.success).toBe(true);
    if (!parsedClear.success) return;

    const updateClear = buildPropertyPatchUpdate(
      rawBodyClearBuilder,
      parsedClear.data,
      { published_at: null },
      '2026-12-24T00:00:00.000Z',
    );
    expect(updateClear.builder_id).toBeNull();
    expect(updateClear.possession_date).toBeNull();
    expect(updateClear.canonical_url).toBeNull();
    expect(updateClear.construction_status).toBeNull();
    expect(updateClear.connectivity_details).toBeNull();
  });

  it('preserves existing.published_at when published, sets nowIso when newly published, and clears when draft', () => {
    const nowIso = '2026-12-24T01:00:00.000Z';
    const existingTs = '2026-03-10T08:30:00.000Z';

    const publishedParsed = propertyUpsertSchema.safeParse({
      ...baseBody,
      publication_status: 'published',
    });
    expect(publishedParsed.success).toBe(true);
    if (!publishedParsed.success) return;

    expect(
      buildPropertyPatchUpdate(baseBody, publishedParsed.data, { published_at: existingTs }, nowIso)
        .published_at,
    ).toBe(existingTs);
    expect(
      buildPropertyPatchUpdate(baseBody, publishedParsed.data, { published_at: null }, nowIso)
        .published_at,
    ).toBe(nowIso);

    const draftBody = { ...baseBody, publication_status: 'draft' };
    const draftParsed = propertyUpsertSchema.safeParse(draftBody);
    expect(draftParsed.success).toBe(true);
    if (!draftParsed.success) return;

    expect(
      buildPropertyPatchUpdate(draftBody, draftParsed.data, { published_at: existingTs }, nowIso)
        .published_at,
    ).toBeNull();
  });
});

describe('Admin site visit & builder project schemas', () => {
  it('validates siteVisitUpdateSchema statuses and notes normalization', () => {
    for (const status of [
      'requested',
      'confirmed',
      'rescheduled',
      'completed',
      'cancelled',
      'no_show',
    ] as const) {
      const ok = siteVisitUpdateSchema.safeParse({
        visit_status: status,
        notes: 'Confirmed over call with buyer',
      });
      expect(ok.success, `Expected valid status: ${status}`).toBe(true);
      if (ok.success) {
        expect(ok.data.visit_status).toBe(status);
        expect(ok.data.notes).toBe('Confirmed over call with buyer');
      }
    }

    const blankNotes = siteVisitUpdateSchema.safeParse({
      visit_status: 'confirmed',
      notes: '   ',
    });
    expect(blankNotes.success).toBe(true);
    if (blankNotes.success) {
      expect(blankNotes.data.notes).toBeNull();
    }

    const nullNotes = siteVisitUpdateSchema.safeParse({
      visit_status: 'cancelled',
      notes: null,
    });
    expect(nullNotes.success).toBe(true);
    if (nullNotes.success) {
      expect(nullNotes.data.notes).toBeNull();
    }

    const omittedNotes = siteVisitUpdateSchema.safeParse({
      visit_status: 'rescheduled',
    });
    expect(omittedNotes.success).toBe(true);
    if (omittedNotes.success) {
      expect(omittedNotes.data.notes).toBeUndefined();
    }

    const badStatus = siteVisitUpdateSchema.safeParse({
      visit_status: 'visited',
    });
    expect(badStatus.success).toBe(false);

    const tooLongNotes = siteVisitUpdateSchema.safeParse({
      visit_status: 'confirmed',
      notes: 'a'.repeat(1001),
    });
    expect(tooLongNotes.success).toBe(false);
  });

  it('validates projectUpsertSchema builder_id/builder_name requirement and locality_id UUID', () => {
    const localityId = '22222222-2222-4222-8222-222222222222';
    const builderId = '33333333-3333-4333-8333-333333333333';

    const withBuilderId = projectUpsertSchema.safeParse({
      builder_id: builderId,
      builder_name: '',
      project_name: 'Horizon Towers',
      locality_id: localityId,
      project_type: 'residential',
      project_status: 'new_launch',
      starting_price: '28000000',
      possession_date: '2028-12-31',
      official_website_url: 'https://example.com/horizon',
      publication_status: 'draft',
    });
    expect(withBuilderId.success).toBe(true);
    if (withBuilderId.success) {
      expect(withBuilderId.data.builder_id).toBe(builderId);
      expect(withBuilderId.data.builder_name).toBeUndefined();
      expect(withBuilderId.data.starting_price).toBe(28000000);
    }

    const withBuilderName = projectUpsertSchema.safeParse({
      builder_id: '',
      builder_name: 'Meridian Developers',
      project_name: 'Meridian Crest',
      locality_id: localityId,
    });
    expect(withBuilderName.success).toBe(true);
    if (withBuilderName.success) {
      expect(withBuilderName.data.builder_id).toBeUndefined();
      expect(withBuilderName.data.builder_name).toBe('Meridian Developers');
    }

    const missingBuilder = projectUpsertSchema.safeParse({
      builder_id: '',
      builder_name: '   ',
      project_name: 'No Builder Project',
      locality_id: localityId,
    });
    expect(missingBuilder.success).toBe(false);

    const badBuilderUuid = projectUpsertSchema.safeParse({
      builder_id: 'not-a-uuid',
      project_name: 'Bad Builder ID',
      locality_id: localityId,
    });
    expect(badBuilderUuid.success).toBe(false);

    const badLocalityUuid = projectUpsertSchema.safeParse({
      builder_id: builderId,
      project_name: 'Bad Locality ID',
      locality_id: 'mulund',
    });
    expect(badLocalityUuid.success).toBe(false);

    const badUrlProtocol = projectUpsertSchema.safeParse({
      builder_id: builderId,
      project_name: 'Bad URL Project',
      locality_id: localityId,
      official_website_url: 'javascript:alert(1)',
    });
    expect(badUrlProtocol.success).toBe(false);
  });
});

describe('resolveBlogPublishedAt', () => {
  const existingTs = '2026-06-15T09:00:00.000Z';
  const requestedTs = '2027-01-10T12:30:00.000Z';
  const nowIso = '2026-12-24T01:00:00.000Z';

  it('preserves existing published_at when editing a scheduled post without requestedPublishedAt', () => {
    expect(resolveBlogPublishedAt('scheduled', undefined, existingTs, nowIso)).toBe(existingTs);
    expect(resolveBlogPublishedAt('scheduled', undefined, null, nowIso)).toBeNull();
  });

  it('uses existing published_at or nowIso when status is published', () => {
    expect(resolveBlogPublishedAt('published', undefined, existingTs, nowIso)).toBe(existingTs);
    expect(resolveBlogPublishedAt('published', undefined, null, nowIso)).toBe(nowIso);
  });

  it('clears published_at to null for draft and archived statuses when omitted', () => {
    expect(resolveBlogPublishedAt('draft', undefined, existingTs, nowIso)).toBeNull();
    expect(resolveBlogPublishedAt('archived', undefined, existingTs, nowIso)).toBeNull();
  });

  it('prefers explicit requestedPublishedAt across all statuses', () => {
    for (const status of ['draft', 'scheduled', 'published', 'archived'] as const) {
      expect(resolveBlogPublishedAt(status, requestedTs, existingTs, nowIso)).toBe(requestedTs);
      expect(resolveBlogPublishedAt(status, requestedTs, null, nowIso)).toBe(requestedTs);
    }
  });
});

describe('buildLeadUpdateFields', () => {
  it('returns an empty object for note_to_log-only lead updates', () => {
    const parsed = leadUpdateSchema.safeParse({
      note_to_log: 'Left a voicemail with buyer',
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const fields = buildLeadUpdateFields(parsed.data);
    expect(fields).toEqual({});
    expect(Object.keys(fields)).toHaveLength(0);
  });

  it('populates provided lead fields and normalizes empty internal_notes to null', () => {
    const assigneeId = '44444444-4444-4444-8444-444444444444';
    const parsed = leadUpdateSchema.safeParse({
      lead_status: 'qualified',
      assigned_to: assigneeId,
      follow_up_date: '2026-12-28',
      internal_notes: 'Buyer interested in 3 BHK',
      note_to_log: 'Qualified via discovery call',
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(buildLeadUpdateFields(parsed.data)).toEqual({
      lead_status: 'qualified',
      assigned_to: assigneeId,
      follow_up_date: '2026-12-28',
      internal_notes: 'Buyer interested in 3 BHK',
    });

    const clearingParsed = leadUpdateSchema.safeParse({
      assigned_to: null,
      follow_up_date: null,
      internal_notes: '',
    });
    expect(clearingParsed.success).toBe(true);
    if (!clearingParsed.success) return;

    expect(buildLeadUpdateFields(clearingParsed.data)).toEqual({
      assigned_to: null,
      follow_up_date: null,
      internal_notes: null,
    });
  });
});

describe('buildProjectEnquiryPrefill', () => {
  it('returns empty prefill when project parameter is blank or missing', () => {
    expect(buildProjectEnquiryPrefill(undefined)).toEqual({
      projectName: '',
      contextLabel: undefined,
      defaultMessage: '',
    });
    expect(buildProjectEnquiryPrefill('   ')).toEqual({
      projectName: '',
      contextLabel: undefined,
      defaultMessage: '',
    });
  });

  it('trims, bounds to 160 chars, and builds builder project context and message', () => {
    expect(buildProjectEnquiryPrefill('  Lodha Parkside  ')).toEqual({
      projectName: 'Lodha Parkside',
      contextLabel: 'Builder Project: Lodha Parkside',
      defaultMessage:
        'I would like verified details, floor plans, and availability for Lodha Parkside.',
    });

    const overlong = 'A'.repeat(200);
    const bounded = buildProjectEnquiryPrefill(overlong);
    expect(bounded.projectName).toHaveLength(160);
    expect(bounded.contextLabel).toBe(`Builder Project: ${'A'.repeat(160)}`);
    expect(bounded.defaultMessage).toContain('A'.repeat(160));
  });
});

describe('normalizeAmenities', () => {
  it('returns empty array for undefined or blank inputs', () => {
    expect(normalizeAmenities(undefined)).toEqual([]);
    expect(normalizeAmenities([])).toEqual([]);
    expect(normalizeAmenities(['', '   '])).toEqual([]);
  });

  it('trims whitespace, removes blanks, and deduplicates preserving first casing', () => {
    expect(
      normalizeAmenities([
        '  Gym  ',
        'Lift',
        'gym',
        'Gym',
        '   ',
        'Swimming Pool',
        'lift ',
        'SWIMMING POOL',
      ]),
    ).toEqual(['Gym', 'Lift', 'Swimming Pool']);
  });
});

describe('didLeadStatusChange & resolveLeadSideEffects', () => {
  const existingLead = {
    lead_status: 'new' as const,
    follow_up_date: '2026-12-28',
    assigned_to: '44444444-4444-4444-8444-444444444444',
    internal_notes: 'Initial note',
  };

  it('detects genuine lead status changes only when requested status differs from existing', () => {
    expect(didLeadStatusChange(undefined, 'new')).toBe(false);
    expect(didLeadStatusChange('new', 'new')).toBe(false);
    expect(didLeadStatusChange('contacted', 'new')).toBe(true);
  });

  it('skips status_change log and webhook when saving unchanged status without other changes', () => {
    const parsed = leadUpdateSchema.parse({
      lead_status: 'new',
      follow_up_date: '2026-12-28',
      assigned_to: '44444444-4444-4444-8444-444444444444',
      internal_notes: 'Initial note',
    });

    expect(resolveLeadSideEffects(parsed, existingLead)).toEqual({
      statusChanged: false,
      shouldDispatchStatusWebhook: false,
      activityLog: null,
    });
  });

  it('logs note without webhook when only internal_notes or note_to_log changes', () => {
    const notesOnly = leadUpdateSchema.parse({
      lead_status: 'new',
      follow_up_date: '2026-12-28',
      assigned_to: '44444444-4444-4444-8444-444444444444',
      internal_notes: 'Updated buyer budget preference',
    });
    const notesResult = resolveLeadSideEffects(notesOnly, existingLead);
    expect(notesResult.statusChanged).toBe(false);
    expect(notesResult.shouldDispatchStatusWebhook).toBe(false);
    expect(notesResult.activityLog?.activity_type).toBe('note');
    expect(notesResult.activityLog?.description).toBeTruthy();

    const explicitNote = leadUpdateSchema.parse({
      lead_status: 'new',
      note_to_log: 'Left voicemail with buyer',
    });
    expect(resolveLeadSideEffects(explicitNote, existingLead)).toEqual({
      statusChanged: false,
      shouldDispatchStatusWebhook: false,
      activityLog: {
        activity_type: 'note',
        description: 'Left voicemail with buyer',
      },
    });
  });

  it('treats empty internal_notes string as null when existing internal_notes is null', () => {
    const clearNoOp = leadUpdateSchema.parse({
      lead_status: 'new',
      internal_notes: '',
    });
    expect(
      resolveLeadSideEffects(clearNoOp, {
        ...existingLead,
        internal_notes: null,
      }),
    ).toEqual({
      statusChanged: false,
      shouldDispatchStatusWebhook: false,
      activityLog: null,
    });
  });

  it('logs update without webhook when follow_up_date or assigned_to changes without status change', () => {
    const followUpChanged = leadUpdateSchema.parse({
      lead_status: 'new',
      follow_up_date: '2026-12-30',
      assigned_to: '55555555-5555-4555-8555-555555555555',
      internal_notes: 'Initial note',
    });
    const result = resolveLeadSideEffects(followUpChanged, existingLead);
    expect(result.statusChanged).toBe(false);
    expect(result.shouldDispatchStatusWebhook).toBe(false);
    expect(result.activityLog?.activity_type).toBe('update');
    expect(result.activityLog?.description).toBeTruthy();
  });

  it('logs status_change and fires webhook when lead_status genuinely changes', () => {
    const changed = leadUpdateSchema.parse({
      lead_status: 'qualified',
      internal_notes: 'Initial note',
    });
    expect(resolveLeadSideEffects(changed, existingLead)).toEqual({
      statusChanged: true,
      shouldDispatchStatusWebhook: true,
      activityLog: {
        activity_type: 'status_change',
        description: 'Status updated to qualified',
      },
    });

    const changedWithNote = leadUpdateSchema.parse({
      lead_status: 'qualified',
      note_to_log: 'Qualified for 3 BHK in Thane',
    });
    expect(resolveLeadSideEffects(changedWithNote, existingLead)).toEqual({
      statusChanged: true,
      shouldDispatchStatusWebhook: true,
      activityLog: {
        activity_type: 'status_change',
        description: 'Qualified for 3 BHK in Thane',
      },
    });
  });
});

describe('mergeLockedPropertyFilters', () => {
  it('clears user listing_type outside locked listing_types while preserving allowed values', () => {
    const outside = mergeLockedPropertyFilters(
      { locality: 'mulund', listing_type: 'resale', page: 1, sort: 'latest' },
      { listing_types: ['new_launch', 'builder_project'] },
    );
    expect(outside.listing_type).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(outside, 'listing_type')).toBe(false);
    expect(outside.listing_types).toEqual(['new_launch', 'builder_project']);
    expect(outside.locality).toBe('mulund');

    const allowed = mergeLockedPropertyFilters(
      { locality: 'thane', listing_type: 'new_launch', page: 1, sort: 'latest' },
      { listing_types: ['new_launch', 'builder_project'] },
    );
    expect(allowed.listing_type).toBe('new_launch');
    expect(allowed.listing_types).toEqual(['new_launch', 'builder_project']);
  });

  it('applies single locked listing_type or category filters', () => {
    const resaleLocked = mergeLockedPropertyFilters(
      { listing_type: 'new_launch', bedrooms: 2, page: 1, sort: 'latest' },
      { listing_type: 'resale' },
    );
    expect(resaleLocked.listing_type).toBe('resale');
    expect(resaleLocked.bedrooms).toBe(2);
  });
});
