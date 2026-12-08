using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.Json.Serialization.Metadata;

namespace Tily.Host.Bridge;

[JsonConverter(typeof(SerializedJsonConverter))]
public sealed class SerializedJson
{
    private SerializedJson(byte[] utf8)
    {
        Utf8 = utf8;
    }

    public byte[] Utf8 { get; }

    public static SerializedJson Of<T>(T value, JsonTypeInfo<T> typeInfo) => new(JsonSerializer.SerializeToUtf8Bytes(value, typeInfo));

    public bool SameAs(SerializedJson? other) => other is not null && Utf8.AsSpan().SequenceEqual(other.Utf8);
}

public sealed class SerializedJsonConverter : JsonConverter<SerializedJson>
{
    public override SerializedJson Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options) =>
        throw new NotSupportedException("Un JSON déjà sérialisé ne se relit pas.");

    public override void Write(Utf8JsonWriter writer, SerializedJson value, JsonSerializerOptions options) =>
        writer.WriteRawValue(value.Utf8, skipInputValidation: true);
}
