# Awari Backend Assessment: Snappy Interaction API

This repository contains the backend implementation for the "Snappy Interaction API", a real-time Like/Unlike feature for a social media platform.

The solution is built with a production-ready, modular architecture using NestJS, MongoDB (with transactions), GraphQL Subscriptions, and Redis (as the PubSub broker)

## 1. 🚀 Setup & Execution

This project is fully containerized and configured to run with a single command using `docker-compose` and an `.env` file [source: 29].

### Prerequisites

* Node.js (v18 or later)
* Docker & Docker Compose
* Git

### Local Run Command

1.  **Clone the repository:**
    ```sh
    git clone <repository-url>
    cd awari-backend-assessment-api
    ```

2.  **Create Environment File:**
    Create a `.env` file in the root of the project and copy the contents from the provided `docker-compose.yml`

3.  **Start all services:**
    This command will build the NestJS image, start the API, MongoDB replica set, and Redis containers.
    ```sh
    docker-compose up --build
    ```

### API Endpoint

Once all containers are running, the GraphQL Playground (used for all testing) will be available at:

**`http://localhost:3000/graphql`**

---

## 2. 🧠 Design Decisions

This section details the key architectural choices made to ensure scalability, speed, and maintainability.

### 2.1. Data Model & Schema

A common approach for this problem is to embed an array of user IDs (`likedBy`) directly on the `Post` document. This design was **explicitly rejected** as it is not scalable. It leads to the "unbounded array" anti-pattern, causing large document sizes, high write contention, and slow queries.

Instead, I implemented a **referencing model** using two separate collections. This provides maximum scalability and performance.

**1. `Post` Collection:**
This collection stores the core post data and the *pre-aggregated counts* . This makes fetching a post and its like/dislike totals an extremely fast read operation.

* `_id`: `ObjectId`
* `content`: `String`
* `likeCount`: `Number`
* `dislikeCount`: `Number`

**2. `Interaction` Collection:**
This collection tracks the state of *who* interacted with *what* post. This allows for a fast lookup of a single user's status on a post [source: 14] without scanning a large array.

* `_id`: `ObjectId`
* `userId`: `String` (Indexed)
* `postId`: `ObjectId` (Indexed, ref: 'Post')
* `state`: `Enum` (['like', 'dislike', 'none'])
* **Unique Compound Index:** A unique index on `{ userId: 1, postId: 1 }` ensures that a user can only have one interaction record per post, which greatly simplifies the toggle logic.

**Justification (Referencing vs. Embedding):**

| Aspect | Rejected (Embedding `likedBy: [IDs]`) | Chosen (Referencing `Interaction` Collection) |
| :--- | :--- | :--- |
| **Write Speed** | **Slow.** Every like/unlike locks the *entire* `Post` document and rewrites a potentially massive array. | **Extremely Fast.** Writes are two isolated, atomic operations: an `upsert` on the small `Interaction` document and an `$inc` on the `Post` document. |
| **Read Speed** | **Slow.** Getting counts requires `$size`, and checking a user's status requires a slow `$in` array search. | **Extremely Fast.** Counts are already on the `Post`. User status is a single, indexed `findOne` query on the `Interaction` collection. |
| **Scalability** | **Poor.** Fails at scale due to the 16MB document limit and the unbounded array anti-pattern. | **Excellent.** `Post` documents remain small. The `Interaction` collection can grow to billions of entries without performance degradation. |
| **Atomicity** | **Difficult.** Toggling from "like" to "dislike" requires two array operations (`$pull` and `$push`), which must be in a transaction. | **Simple.** The entire state change is handled inside a single MongoDB Transaction [source: 13] that performs two simple, atomic updates. |

### 2.2. Real-Time Flow

The real-time update sequence is as follows:

1.  A client executes the `likePost` (or `dislikePost`) mutation, providing a `postId`.
2.  The `AuthGuard` (see below) retrieves the `userId` from the `Authorization` header.
3.  The `PostService` initiates a **MongoDB Transaction** (requiring the replica set) to ensure atomicity.
4.  **Inside the transaction:**
    a.  It finds the user's *current* interaction state (e.g., 'like', 'dislike', or 'none') from the `Interaction` collection.
    b.  It calculates the required deltas (e.g., if changing 'dislike' to 'like', the deltas are `{ likeCount: 1, dislikeCount: -1 }`).
    c.  It atomically updates the `Post` document using `$inc` with these deltas.
    d.  It updates (or creates) the `Interaction` document to set the user's new state (e.g., `state: 'like'`).
5.  The transaction is committed.
6.  The `PostService` then publishes a payload to a **dynamic Redis PubSub topic** specific to that post (e.g., `POST_UPDATE_60b8d295f1d2a1001a2b3c4d`) [source: 16].
7.  The `onPostUpdate` subscription resolver, which is listening to that *exact* dynamic topic, receives the payload from Redis.
8.  The payload (containing the new counts) is instantly broadcast via WebSockets to all clients subscribed to that specific `postId`.

### 2.3. Security/Auth Mock

To fulfill the mock authentication requirement, a simple NestJS `AuthGuard` is implemented.

* It inspects the `Authorization` header on incoming GraphQL requests.
* To "authenticate" as a user, you must provide a header in the format: `Authorization: Bearer <user-id>`.
* **Example:** `Authorization: Bearer user-123`
* The guard extracts the `<user-id>` (e.g., "user-123") and attaches it to the GraphQL context. This ID is then used in all mutations to identify the "current user".

---

## 3. 🧪 Testing & Verification

You can test the entire flow using the GraphQL Playground at `http://localhost:3000/graphql`.

### 3.1. Test Case 1: Helper Mutation (Create a Post)

First, run this mutation to get a `postId` to test with.

```graphql
# Query
mutation CreatePost {
  createPost(createPostInput: { content: "This is my test post!" }) {
    _id
    content
    likeCount
    dislikeCount
  }
}

Response
{
  "data": {
    "createPost": {
      "_id": "60b8d295f1d2a1001a2b3c4d", // <-- Copy this ID!
      "content": "This is my test post!",
      "likeCount": 0,
      "dislikeCount": 0
    }
  }
}

```
### 3.2. Test Case 2: Subscription (Listen for Updates)

```graphql
# Query
subscription OnPostUpdate($postId: String!) {
  onPostUpdate(postId: $postId) {
    _id
    likeCount
    dislikeCount
  }
}

# Variables (Query Variables panel)
{
  "postId": "60b8d295f1d2a1001a2b3c4d" # <-- Paste the ID from Step 1
}

```

### Test Case 3: Mutation (Like a Post)

```graphql
mutation LikePost($postId: String!) {
  likePost(postId: $postId) {
    _id
    likeCount
    dislikeCount
    userHasLiked
    userHasDisliked
  }
}

# Variables (Query Variables panel)
{
  "postId": "60b8d295f1d2a1001a2b3c4d" # <-- Paste the ID from Step 1
}

# HTTP HEADERS (panel at the bottom-left of Playground)
{
  "Authorization": "Bearer user-123" # <-- This is the mock user
}

```

### 3.4. Test Scenario Instructions
Follow these steps to observe the real-time functionality:

1. Open Playground: Go to http://localhost:3000/graphql.

2. Create Post: Run the createPost mutation (Test Case 1) and copy the _id from the response.

3. Open Tab 1 (Subscriber): Open a new browser tab to the same URL (http://localhost:3000/graphql).

4. In Tab 1: Paste the onPostUpdate subscription (Test Case 2) and the variables (using the copied postId). Press the "Play" button. The panel will show "Listening...".

5. Go to Tab 2 (Mutator): Go back to your first browser tab.

6. In Tab 2: Paste the likePost mutation (Test Case 3) and its variables. Crucially, open the "HTTP HEADERS" panel at the bottom and add the Authorization header as shown.

7. In Tab 2: Press the "Play" button to execute the likePost mutation.

8. Observe Tab 1: Immediately look at Tab 1. You will see the new counts (e.g., { "likeCount": 1, "dislikeCount": 0 }) instantly pushed to the listening client.

9. Test Toggle: In Tab 2, run the same likePost mutation again. Observe in Tab 1 that the likeCount instantly toggles back to 0.

10. Test Conflict: In Tab 2, run the dislikePost mutation (same structure as likePost). Observe in Tab 1 that the counts update to { "likeCount": 0, "dislikeCount": 1 }.
