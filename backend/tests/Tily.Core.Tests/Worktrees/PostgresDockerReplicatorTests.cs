using Tily.Core.Worktrees;
using Xunit;

namespace Tily.Core.Tests.Worktrees;

public sealed class PostgresDockerReplicatorTests
{
    [Fact]
    public void ExistingDatabasesQuery_WhenSourceAndTarget_ThenAsksBothInOneQuery()
    {
        var query = PostgresDockerReplicator.ExistingDatabasesQuery(["app", "app_feature", "app"]);

        Assert.Equal("SELECT datname FROM pg_database WHERE datname IN ('app', 'app_feature');", query);
    }
}
