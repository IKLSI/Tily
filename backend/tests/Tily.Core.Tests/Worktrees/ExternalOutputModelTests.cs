using Tily.Core.Worktrees;
using Xunit;

namespace Tily.Core.Tests.Worktrees;

public sealed class ExternalOutputModelTests
{
    private const string Warning = "WARNING: could not change directory";

    [Theory]
    [InlineData("sortie", $"sortie\n{Warning}")]
    [InlineData("", Warning)]
    public void Details_WhenErrorStreamFilled_ThenJoinsFilledStreams(string output, string expected)
    {
        var result = new ExternalOutputModel(1, output, Warning);

        Assert.Equal(expected, result.Details);
    }
}
