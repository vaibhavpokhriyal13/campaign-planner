import { MongoClient } from "mongodb";

// Stores each plan as one MongoDB document. Used in production.
export function createMongoStore(uri) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  const plans = client.db("campaign_planner").collection("plans");
  const withoutMongoId = { projection: { _id: 0 } };

  return {
    list: () => plans.find({}, withoutMongoId).sort({ createdAt: -1 }).limit(100).toArray(),
    get: (id) => plans.findOne({ _id: id }, withoutMongoId),
    insert: (plan) => plans.insertOne({ _id: plan.id, ...plan }),
    // Matches on the version too, so a stale save changes nothing and returns false.
    async replace(plan, expectedVersion) {
      const result = await plans.replaceOne({ _id: plan.id, version: expectedVersion }, plan);
      return result.matchedCount === 1;
    },
  };
}
