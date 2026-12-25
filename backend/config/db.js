import mongoose  from "mongoose"
import dotenv from "dotenv"
import RefreshSession from "../modules/auth/refresh-session.model.js"

dotenv.config({ quiet: true })

const migrateLegacyRefreshSessionIndexes = async () => {
    const collection = RefreshSession.collection
    const existingCollection = await mongoose.connection.db
        .listCollections({ name: collection.name }, { nameOnly: true })
        .hasNext()

    if (!existingCollection) {
        await mongoose.connection.db.createCollection(collection.name)
    }

    // Remove the old tokenHash unique index before creating indexes for the
    // current schema. It rejects multiple legacy documents with tokenHash:null.
    const indexes = await collection.indexes()
    const legacyIndex = indexes.find((index) =>
        index.name === "tokenHash_1" &&
        index.unique === true &&
        Object.keys(index.key || {}).length === 1 &&
        index.key.tokenHash === 1
    )

    if (legacyIndex) {
        await collection.dropIndex(legacyIndex.name)
    }

    // Old session rows have no credentials understood by the current auth
    // system. Remove only malformed legacy rows so required unique indexes can
    // be created without touching valid current sessions.
    const cleanup = await collection.deleteMany({
        $or: [
            { sessionId: { $exists: false } },
            { sessionId: null },
            { sessionId: "" },
            { tokenFamilyId: { $exists: false } },
            { userId: { $exists: false } },
            { refreshTokenHash: { $exists: false } },
            { refreshTokenHash: null },
            { authVersion: { $exists: false } },
            { expiresAt: { $exists: false } },
            { absoluteExpiresAt: { $exists: false } },
        ],
    })
    await RefreshSession.createIndexes()
}

const connectDb = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI)
        await migrateLegacyRefreshSessionIndexes()
        console.log("DB connected")
    } catch (error) {
        process.exit(1)
    }
}

export default connectDb;
