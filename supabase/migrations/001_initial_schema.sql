-- ============================================================
-- ENABLE EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLE: influencers
-- Purpose: Stores the digital identity of each AI persona.
-- Critical: anchor_portrait_url is the immutable "face lock".
-- ============================================================
CREATE TABLE influencers (
    id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id              UUID NOT NULL,
    name                 TEXT NOT NULL,
    niche                TEXT NOT NULL,
    personality_traits   TEXT[] DEFAULT '{}',
    base_prompt          TEXT NOT NULL,
    anchor_portrait_url  TEXT,
    luma_generation_id   TEXT,       -- Tracks the original Luma job
    created_at           TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at           TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- TABLE: posts
-- Purpose: Content queue with scheduling and status tracking.
-- ============================================================
CREATE TABLE posts (
    id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    influencer_id        UUID REFERENCES influencers(id) ON DELETE CASCADE,
    user_id              UUID NOT NULL,
    media_url            TEXT NOT NULL,
    media_type           TEXT DEFAULT 'image',   -- 'image' | 'video'
    caption              TEXT,
    platform_targets     TEXT[] DEFAULT '{}',
    scheduled_at         TIMESTAMP WITH TIME ZONE,
    status               TEXT DEFAULT 'draft',   -- draft|scheduled|posted|failed
    zeno_post_id         TEXT,
    error_message        TEXT,                   -- Capture failure reasons
    generation_prompt    TEXT,                   -- The exact prompt used to generate
    created_at           TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- TABLE: social_accounts
-- Purpose: Zeno-connected platform credentials per user.
-- ============================================================
CREATE TABLE social_accounts (
    id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id              UUID NOT NULL,
    platform             TEXT NOT NULL,          -- 'instagram'|'tiktok'|'twitter'
    platform_account_id  TEXT,
    account_name         TEXT,
    zeno_account_token   TEXT,                   -- Encrypted Zeno OAuth token
    is_active            BOOLEAN DEFAULT TRUE,
    connected_at         TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- TABLE: generation_jobs
-- Purpose: Tracks Luma async jobs to prevent duplicate polling.
-- ============================================================
CREATE TABLE generation_jobs (
    id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    influencer_id        UUID REFERENCES influencers(id) ON DELETE CASCADE,
    user_id              UUID NOT NULL,
    luma_job_id          TEXT NOT NULL UNIQUE,
    job_type             TEXT DEFAULT 'image',   -- 'image' | 'video'
    status               TEXT DEFAULT 'pending', -- pending|processing|complete|failed
    result_url           TEXT,
    prompt_used          TEXT,
    created_at           TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at         TIMESTAMP WITH TIME ZONE
);

-- ============================================================
-- INDEXES: For dashboard query performance
-- ============================================================
CREATE INDEX idx_posts_influencer_id    ON posts(influencer_id);
CREATE INDEX idx_posts_scheduled_status ON posts(scheduled_at, status);
CREATE INDEX idx_posts_user_id          ON posts(user_id);
CREATE INDEX idx_influencers_user_id    ON influencers(user_id);
CREATE INDEX idx_social_accounts_user   ON social_accounts(user_id, platform);
CREATE INDEX idx_gen_jobs_luma_id       ON generation_jobs(luma_job_id);

-- ============================================================
-- ROW LEVEL SECURITY: Users only see their own data
-- ============================================================
ALTER TABLE influencers      ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts             ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_accounts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE generation_jobs   ENABLE ROW LEVEL SECURITY;

-- Influencers RLS
CREATE POLICY "influencers_owner_all" ON influencers
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- Posts RLS
CREATE POLICY "posts_owner_all" ON posts
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- Social Accounts RLS
CREATE POLICY "social_accounts_owner_all" ON social_accounts
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- Generation Jobs RLS
CREATE POLICY "gen_jobs_owner_all" ON generation_jobs
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- ============================================================
-- FUNCTION: Auto-update updated_at timestamp
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_influencers_updated_at
    BEFORE UPDATE ON influencers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
